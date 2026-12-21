import { CITATIONS, SOURCES } from '../catalog.js';
import { FeedError } from '../error.js';
import { getText, nowOf } from '../http.js';
import { compact, inBounds, zonedTime } from '../parse.js';
import type { AirMonitor, AirNowArea, AirNowHour, AirNowSite } from '../types/air.js';
import type { Bounds, FeedIo } from '../types/record.js';

const KEEP = new Set(['PM2.5', 'PM10', 'OZONE', 'NO2', 'SO2', 'CO']);
const UNIT: Record<string, string> = { 'UG/M3': 'µg/m³', PPB: 'ppb', PPM: 'ppm' };

export interface AirNowAreasQuery extends FeedIo {
  state: string;
  areas: string[];
  tz: string;
  observedOnly?: boolean;
}

export interface AirNowMonitorsQuery extends FeedIo {
  bounds: Bounds;
  maxAgeMs?: number;
}

const siteId = (id: string) => id.replace(/^840/, '');

function gmt(date: string, time: string): number {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{2})$/.exec(date.trim());
  if (!m || !/^\d{2}:\d{2}$/.test(time.trim())) return 0;
  return Date.parse(`20${m[3]}-${m[1]!.padStart(2, '0')}-${m[2]!.padStart(2, '0')}T${time.trim()}:00Z`);
}

export function airNowHourStamp(t: number): string {
  const d = new Date(t), p = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}`;
}

export function parseAirNowSites(text: string, bounds?: Bounds): AirNowSite[] {
  const out = new Map<string, AirNowSite>();
  for (const line of text.split('\n')) {
    const f = line.split('|');
    if (f.length < 10 || f[4] !== 'Active') continue;
    const lat = +f[8]!, lon = +f[9]!;
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    if (bounds && !inBounds(lat, lon, bounds)) continue;
    const id = siteId(f[0] ?? '');
    if (!out.has(id)) out.set(id, { id, name: (f[3] ?? '').trim() || id, lat, lon });
  }
  return [...out.values()];
}

export function parseAirNowHourly(text: string): AirNowHour[] {
  const out: AirNowHour[] = [];
  for (const line of text.split('\n')) {
    const f = line.split('|');
    if (f.length < 8 || !KEEP.has(f[5] ?? '')) continue;
    const t = gmt(f[0] ?? '', f[1] ?? ''), value = +f[7]!;
    if (!t || !Number.isFinite(value)) continue;
    out.push({ id: siteId(f[2] ?? ''), name: (f[3] ?? '').trim(), param: f[5]!, unit: UNIT[f[6] ?? ''] ?? (f[6] ?? '').toLowerCase(), value, t, agency: (f[8] ?? '').trim() });
  }
  return out;
}

export function parseAirNowAreas(text: string, query: Pick<AirNowAreasQuery, 'state' | 'areas' | 'tz' | 'observedOnly'>): AirNowArea[] {
  const want = new Set(query.areas);
  const out: AirNowArea[] = [];
  for (const line of text.split('\n')) {
    const f = line.split('|');
    if (f[8] !== query.state || !want.has(f[7] ?? '')) continue;
    if ((query.observedOnly ?? true) && f[5] !== 'O') continue;
    const m = /(\d+)\/(\d+)\/(\d+)/.exec(f[1] ?? '');
    const date = m ? `20${m[3]}-${m[1]!.padStart(2, '0')}-${m[2]!.padStart(2, '0')}` : '';
    const t = date && f[2] ? zonedTime(date, f[2], query.tz) : undefined;
    if (!t || +f[12]! < 0) continue;
    out.push({ name: f[7]!, state: f[8]!, pollutant: f[11]!, aqi: +f[12]!, category: f[13]!, t });
  }
  return out;
}

export async function airNowAreas(query: AirNowAreasQuery): Promise<AirNowArea[]> {
  const text = await getText(`${SOURCES.airnow.today}/reportingarea.dat`, { ...query, timeoutMs: query.timeoutMs ?? 40_000 });
  return parseAirNowAreas(text, query);
}

async function latestHourly(query: FeedIo): Promise<string> {
  const now = nowOf(query);
  let best = '';
  for (let i = 0; i < 8; i++) {
    try {
      const text = await getText(`${SOURCES.airnow.today}/HourlyData_${airNowHourStamp(now - i * 3600e3)}.dat`, { ...query, timeoutMs: query.timeoutMs ?? 40_000 });
      if (text.split('\n').length >= 4000) return text;
      if (text.length > best.length) best = text;
    } catch { /* current GMT hour can lag */ }
  }
  if (best.length > 40) return best;
  throw new FeedError('no AirNow hourly file', 'airnow');
}

export async function airNowMonitors(query: AirNowMonitorsQuery): Promise<AirMonitor[]> {
  const sites = parseAirNowSites(await getText(`${SOURCES.airnow.today}/monitoring_site_locations.dat`, { ...query, timeoutMs: query.timeoutMs ?? 60_000 }), query.bounds);
  const byId = new Map(sites.map((site) => [site.id, site]));
  const grouped = new Map<string, AirNowHour[]>();
  const maxAge = query.maxAgeMs ?? 6 * 3600e3;
  const now = nowOf(query);
  for (const row of parseAirNowHourly(await latestHourly(query))) {
    if (now - row.t > maxAge || !byId.has(row.id)) continue;
    grouped.set(row.id, [...(grouped.get(row.id) ?? []), row]);
  }
  const out: AirMonitor[] = [];
  for (const [id, rows] of grouped) {
    const site = byId.get(id)!;
    const latest = new Map<string, AirNowHour>();
    for (const row of rows.sort((a, b) => a.t - b.t)) latest.set(row.param, row);
    const values = [...latest.values()];
    out.push(compact({
      id: `airnow:${id}`,
      t: Math.max(...values.map((row) => row.t)),
      basis: 'observed',
      citation: CITATIONS.airnow,
      name: site.name,
      lat: site.lat,
      lon: site.lon,
      agency: values[0]?.agency,
      readings: values.map((row) => ({ param: row.param, value: row.value, unit: row.unit })),
    }));
  }
  return out;
}

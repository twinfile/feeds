import { CITATIONS, SOURCES, fill } from '../catalog.js';
import { getText, nowOf } from '../http.js';
import { compact, inBounds } from '../parse.js';
import type { Bounds, FeedIo } from '../types/record.js';
import type { BuoyObservation } from '../types/sea.js';

export interface NdbcQuery extends FeedIo {
  station?: string;
  bounds?: Bounds;
  maxAgeMs?: number;
  skipIds?: string[];
}

function missing(v: string | undefined): number | undefined {
  if (v == null || v === 'MM' || v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

function parseTable(text: string): Record<string, string>[] {
  const lines = text.split('\n');
  const header = (lines[0] ?? '').replace('#', '').trim().split(/\s+/);
  return lines.slice(2).filter(Boolean).map((line) => Object.fromEntries(line.trim().split(/\s+/).map((v, i) => [header[i] ?? String(i), v])));
}

function when(row: Record<string, string>): number | undefined {
  const year = Number(row.YY ?? row.YYYY), month = Number(row.MM), day = Number(row.DD), hour = Number(row.hh), minute = Number(row.mm);
  if (![year, month, day, hour, minute].every(Number.isFinite)) return undefined;
  return Date.UTC(year, month - 1, day, hour, minute);
}

function mapRow(row: Record<string, string>, names: Record<string, string> = {}): BuoyObservation | undefined {
  const station = row.STN, lat = Number(row.LAT), lon = Number(row.LON), t = when(row);
  if (!station || !t || !Number.isFinite(lat) || !Number.isFinite(lon)) return undefined;
  return compact({
    id: `ndbc:${station}`,
    t,
    basis: 'observed' as const,
    citation: CITATIONS.ndbc,
    station,
    name: names[station.toUpperCase()],
    lat,
    lon,
    waveM: missing(row.WVHT),
    periodS: missing(row.DPD),
    dirDeg: missing(row.MWD),
    waterTempC: missing(row.WTMP),
    windMps: missing(row.WSPD),
    windDir: missing(row.WDIR),
    gustMps: missing(row.GST),
    airTempC: missing(row.ATMP),
    pressureHpa: missing(row.PRES),
    visibilityNmi: missing(row.VIS),
  });
}

export async function ndbcStation(query: NdbcQuery & { station: string }): Promise<BuoyObservation[]> {
  const url = fill(SOURCES.ndbc.realtime, { station: query.station }, false);
  const text = await getText(url, { ...query, timeoutMs: query.timeoutMs ?? 20_000 });
  const now = nowOf(query), maxAge = query.maxAgeMs ?? 3 * 3600e3;
  return parseTable(text).map((row) => mapRow({ ...row, STN: query.station })).filter((row): row is BuoyObservation => row != null && now - row.t < maxAge);
}

export async function ndbcLatest(query: NdbcQuery = {}): Promise<BuoyObservation[]> {
  const [obs, xml] = await Promise.all([
    getText(SOURCES.ndbc.latest, { ...query, timeoutMs: query.timeoutMs ?? 20_000 }),
    getText(SOURCES.ndbc.stations, { ...query, timeoutMs: query.timeoutMs ?? 20_000 }).catch(() => ''),
  ]);
  const names: Record<string, string> = {};
  for (const m of xml.matchAll(/<station id="(\w+)"[^>]*?name="([^"]*)"/g)) {
    names[m[1]!.toUpperCase()] = m[2]!.replace(/&amp;/g, '&').replace(/&apos;|&#39;/g, "'");
  }
  const now = nowOf(query), maxAge = query.maxAgeMs ?? 4 * 3600e3;
  const skip = new Set((query.skipIds ?? []).map((id) => id.toUpperCase()));
  return parseTable(obs).map((row) => mapRow(row, names)).filter((row): row is BuoyObservation => {
    if (!row || now - row.t > maxAge) return false;
    if (skip.has(row.station.toUpperCase())) return false;
    if (query.bounds && !inBounds(row.lat, row.lon, query.bounds)) return false;
    return true;
  });
}

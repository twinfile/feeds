import { CITATIONS, fill, SOURCES } from '../catalog.js';
import { FeedError } from '../error.js';
import { getText, nowOf } from '../http.js';
import { compact, csv, inBounds, ts } from '../parse.js';
import type { Bounds, FeedIo } from '../types/record.js';
import type { Fire } from '../types/hazards.js';

export interface FiresQuery extends FeedIo {
  bounds?: Bounds;
  region?: 'usa' | 'world';
  maxAgeMs?: number;
  limit?: number;
}

function keepConfidence(c: string): boolean {
  const s = c.trim().toLowerCase();
  if (s === 'l' || s === 'low') return false;
  if (s === 'n' || s === 'h' || s === 'nominal' || s === 'high') return true;
  const n = +s;
  return Number.isFinite(n) ? n >= 30 : false;
}

function when(date: string, time: string): number | undefined {
  const hhmm = time.padStart(4, '0');
  return ts(`${date}T${hhmm.slice(0, 2)}:${hhmm.slice(2, 4)}:00Z`);
}

export interface FirmsRow {
  latitude: number;
  longitude: number;
  acqDate: string;
  acqTime: string;
  satellite: string;
  instrument: string;
  confidence: string;
  version?: string;
  brightTi4?: number;
  brightTi5?: number;
  scan?: number;
  track?: number;
  frp?: number;
  daynight?: string;
}

function optionalNumber(value: string | undefined): number | undefined {
  if (value == null || value.trim() === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

const FIRMS_COLUMNS = ['latitude', 'longitude', 'acq_date', 'acq_time', 'satellite', 'instrument', 'confidence'] as const;

function firmsHeader(text: string): string[] {
  const line = text.split(/\r?\n/).find((part) => part.trim());
  return line ? line.split(',').map((part) => part.trim().toLowerCase()) : [];
}

/** Parsed FIRMS CSV rows, including columns ingest pipelines keep. */
export function parseFirmsDetections(text: string): FirmsRow[] {
  if (!text.trim()) return [];
  const header = firmsHeader(text);
  if (FIRMS_COLUMNS.some((name) => !header.includes(name))) {
    throw new FeedError('FIRMS CSV missing required columns', 'firms');
  }
  const out: FirmsRow[] = [];
  for (const raw of csv(text)) {
    const row = Object.fromEntries(Object.entries(raw).map(([key, value]) => [key.toLowerCase(), value]));
    const latitude = Number(row.latitude), longitude = Number(row.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !row.acq_date || !row.acq_time) continue;
    out.push({
      latitude,
      longitude,
      acqDate: row.acq_date,
      acqTime: row.acq_time,
      satellite: row.satellite ?? '',
      instrument: row.instrument ?? '',
      confidence: row.confidence ?? '',
      version: row.version || undefined,
      brightTi4: optionalNumber(row.bright_ti4),
      brightTi5: optionalNumber(row.bright_ti5),
      scan: optionalNumber(row.scan),
      track: optionalNumber(row.track),
      frp: optionalNumber(row.frp),
      daynight: row.daynight || undefined,
    });
  }
  return out;
}

export interface FirmsAreaQuery {
  mapKey: string;
  dataset: string;
  area: string;
  dayRange: number;
  startDate?: string;
}

export function firmsAreaCsvUrl(query: FirmsAreaQuery): string {
  const base = fill(SOURCES.firms.area, {
    mapKey: query.mapKey,
    dataset: query.dataset,
    area: query.area,
    dayRange: query.dayRange,
  }, false);
  return query.startDate ? `${base}/${query.startDate}` : base;
}

export async function fetchFirmsCsv(url: string, io: FeedIo = {}): Promise<string> {
  return getText(url, { ...io, timeoutMs: io.timeoutMs ?? 40_000 });
}

export async function fetchFirmsAreaCsv(query: FirmsAreaQuery, io: FeedIo = {}): Promise<string> {
  return fetchFirmsCsv(firmsAreaCsvUrl(query), io);
}

export function parseFirmsCsv(text: string, query: FiresQuery = {}, now = Date.now()): Fire[] {
  const maxAge = query.maxAgeMs ?? 36 * 3600e3;
  const limit = query.limit ?? 200;
  const out: Fire[] = [], seen = new Set<string>();
  for (const row of csv(text)) {
    const lat = +row.latitude!, lon = +row.longitude!, t = when(row.acq_date ?? '', row.acq_time ?? '');
    if (!t || now - t > maxAge || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    if (query.bounds && !inBounds(lat, lon, query.bounds)) continue;
    if (!keepConfidence(row.confidence ?? '')) continue;
    const id = `${row.satellite ?? 'sat'}:${lat.toFixed(3)}:${lon.toFixed(3)}:${row.acq_date}:${row.acq_time}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const frp = +row.frp!;
    const dayNight = row.daynight === 'N' ? 'night' : row.daynight === 'D' ? 'day' : undefined;
    out.push(compact({
      id: `firms:${id}`,
      t,
      basis: 'observed',
      citation: CITATIONS.firms,
      lat,
      lon,
      satellite: row.satellite || undefined,
      frpMw: Number.isFinite(frp) ? frp : undefined,
      confidence: row.confidence || undefined,
      dayNight,
    }));
    if (out.length >= limit) break;
  }
  return out;
}

export async function fires(query: FiresQuery = {}): Promise<Fire[]> {
  const region = query.region ?? 'usa';
  const urls = region === 'world' ? SOURCES.firms.world : SOURCES.firms.usa;
  const now = nowOf(query);
  const texts = await Promise.all(urls.map((url) => getText(url, { ...query, timeoutMs: query.timeoutMs ?? 40_000 }).catch(() => '')));
  if (texts.every((t) => t.length < 40)) throw new FeedError('no FIRMS fire files', 'firms');
  const out: Fire[] = [], seen = new Set<string>();
  for (const text of texts) {
    if (text.length < 40) continue;
    for (const fire of parseFirmsCsv(text, query, now)) {
      if (seen.has(fire.id)) continue;
      seen.add(fire.id);
      out.push(fire);
      if (out.length >= (query.limit ?? 200)) return out;
    }
  }
  return out;
}

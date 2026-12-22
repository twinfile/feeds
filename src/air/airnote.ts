import { CITATIONS, SOURCES } from '../catalog.js';
import { listS3ObjectKeys, s3ObjectUrl } from '../civic/s3.js';
import { getJson, nowOf } from '../http.js';
import { compact, distKm, inBounds, ts } from '../parse.js';
import type { SafecastAirReading } from '../types/air.js';
import type { Bounds, FeedIo, Point } from '../types/record.js';

const DEFAULT_UNIT = 'µg/m³';
const DEFAULT_DISTANCE_M = 50_000;
const DEFAULT_MAX_AGE_MS = 14 * 864e5;
const DEFAULT_LIVE_MAX_OBJECTS = 6;
const DEFAULT_READINGS_MAX_OBJECTS = 12;
const PM_FIELDS = ['pm02_5', 'pm01_0', 'pm10_0'] as const;
const ISO_KEY = /(\d{4}-\d{2}-\d{2})-(\d{2}:\d{2}:\d{2})-(\d{4}-\d{2}-\d{2})-(\d{2}:\d{2}:\d{2})-/;
const US_KEY = /(?:^|\/)(\d{13,})-(\d{13,})-\d+\.json$/;

export interface AirnoteListQuery extends FeedIo {
  bucket?: string;
  prefix?: string;
  region?: string;
}

export interface AirnoteReadingsQuery extends AirnoteListQuery {
  capturedAfter?: string;
  parameter?: string;
  maxObjects?: number;
  at?: Point;
  bounds?: Bounds;
  distanceM?: number;
}

export interface AirnoteQuery extends AirnoteListQuery {
  at: Point;
  bounds?: Bounds;
  distanceM?: number;
  maxAgeMs?: number;
  parameter?: string;
  maxObjects?: number;
}

function bucketOf(query: AirnoteListQuery): string {
  return query.bucket ?? String(SOURCES.airnote.bucket);
}

function prefixOf(query: AirnoteListQuery): string {
  return query.prefix ?? String(SOURCES.airnote.prefix);
}

function regionOf(query: AirnoteListQuery): string {
  return query.region ?? String(SOURCES.airnote.region);
}

function monthPrefix(monthIso: string, prefix: string): string {
  return `${prefix}${monthIso}/`;
}

function monthsCovering(startMs: number, endMs: number): string[] {
  const months: string[] = [];
  const cursor = new Date(Date.UTC(new Date(startMs).getUTCFullYear(), new Date(startMs).getUTCMonth(), 1));
  const last = Date.UTC(new Date(endMs).getUTCFullYear(), new Date(endMs).getUTCMonth(), 1);
  while (cursor.getTime() <= last) {
    months.push(cursor.toISOString().slice(0, 7));
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  return months;
}

function epochMs(raw: string): number | undefined {
  const value = Number(raw);
  if (!Number.isFinite(value)) return undefined;
  if (value > 1e14) return Math.round(value / 1000);
  if (value > 1e11) return Math.round(value);
  return Math.round(value * 1000);
}

/** Inclusive time range encoded in an Airnote archive object key. */
export function airnoteKeyRange(key: string): { startMs: number; endMs: number } | undefined {
  const iso = ISO_KEY.exec(key);
  if (iso) {
    const startMs = Date.parse(`${iso[1]}T${iso[2]}Z`);
    const endMs = Date.parse(`${iso[3]}T${iso[4]}Z`);
    if (Number.isFinite(startMs) && Number.isFinite(endMs)) return { startMs, endMs };
  }
  const stamped = US_KEY.exec(key);
  if (!stamped) return undefined;
  const startMs = epochMs(stamped[1]!);
  const endMs = epochMs(stamped[2]!);
  if (startMs == null || endMs == null) return undefined;
  return { startMs, endMs };
}

function overlaps(range: { startMs: number; endMs: number } | undefined, afterMs: number, beforeMs: number): boolean {
  if (!range) return true;
  return range.endMs >= afterMs && range.startMs <= beforeMs;
}

/** Airnote archive object keys for one UTC month. */
export async function listAirnoteMonthKeys(monthIso: string, query: AirnoteListQuery = {}): Promise<string[]> {
  return listS3ObjectKeys({
    bucket: bucketOf(query),
    region: regionOf(query),
    prefix: monthPrefix(monthIso, prefixOf(query)),
    ...query,
  });
}

export function airnoteObjectUrl(
  key: string,
  bucket: string = String(SOURCES.airnote.bucket),
  region: string = String(SOURCES.airnote.region),
): string {
  return s3ObjectUrl(bucket, key, region);
}

/** Raw Airnote archive object JSON. */
export async function fetchAirnoteObject(key: string, query: AirnoteListQuery = {}): Promise<unknown> {
  return getJson(airnoteObjectUrl(key, bucketOf(query), regionOf(query)), {
    ...query,
    timeoutMs: query.timeoutMs ?? 40_000,
    maxBytes: query.maxBytes ?? 40_000_000,
  });
}

export function parseAirnoteObject(raw: unknown): Record<string, unknown>[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((row): row is Record<string, unknown> => !!row && typeof row === 'object');
}

function resolveAirnoteParameter(preferred?: string): string {
  const trimmed = preferred?.trim();
  if (trimmed === 'pms_pm02_5' || trimmed === 'opc_pm02_5') return 'pm02_5';
  if (trimmed === 'pms_pm01_0' || trimmed === 'opc_pm01_0') return 'pm01_0';
  if (trimmed === 'pms_pm10_0' || trimmed === 'opc_pm10_0') return 'pm10_0';
  if (trimmed && (PM_FIELDS as readonly string[]).includes(trimmed)) return trimmed;
  return 'pm02_5';
}

function bodyOf(event: Record<string, unknown>): Record<string, unknown> | undefined {
  return event.body && typeof event.body === 'object' ? event.body as Record<string, unknown> : undefined;
}

function pickPm(body: Record<string, unknown>, parameter: string): number | undefined {
  const primary = body[parameter];
  if (typeof primary === 'number' && Number.isFinite(primary)) return primary;
  for (const field of PM_FIELDS) {
    const value = body[field];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return undefined;
}

function coord(event: Record<string, unknown>, names: string[]): number | undefined {
  for (const name of names) {
    const value = event[name];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return undefined;
}

/** One Airnote archive event as a lat/lon PM reading. */
export function normalizeAirnoteEvent(
  event: Record<string, unknown>,
  parameter: string = resolveAirnoteParameter(),
): SafecastAirReading | null {
  const body = bodyOf(event);
  if (!body) return null;
  const field = resolveAirnoteParameter(parameter);
  const value = pickPm(body, field);
  const lat = coord(event, ['best_lat', 'where_lat', 'tri_lat', 'tower_lat']);
  const lon = coord(event, ['best_lon', 'where_lon', 'tri_lon', 'tower_lon']);
  const t = ts(event.when);
  if (value == null || lat == null || lon == null || t == null) return null;
  const deviceId = typeof event.device === 'string' && event.device ? event.device : undefined;
  const capturedAt = new Date(t).toISOString();
  const id = (typeof event.event === 'string' && event.event)
    || (deviceId ? `${deviceId}:${capturedAt}` : `${lat},${lon}:${capturedAt}:${value}`);
  return compact({
    id,
    t,
    basis: 'observed' as const,
    citation: CITATIONS.airnote,
    lat,
    lon,
    value,
    unit: DEFAULT_UNIT,
    capturedAt,
    parameter: field,
    deviceId,
  });
}

function inPlace(reading: SafecastAirReading, query: AirnoteReadingsQuery): boolean {
  if (query.bounds && !inBounds(reading.lat, reading.lon, query.bounds)) return false;
  if (!query.at) return true;
  const distanceM = query.distanceM ?? (query.bounds ? undefined : DEFAULT_DISTANCE_M);
  if (distanceM == null) return true;
  return distKm(query.at.lat, query.at.lon, reading.lat, reading.lon) * 1000 <= distanceM;
}

async function recentAirnoteKeys(query: AirnoteReadingsQuery, afterMs: number, beforeMs: number): Promise<string[]> {
  const keys: string[] = [];
  for (const month of monthsCovering(afterMs, beforeMs)) {
    keys.push(...await listAirnoteMonthKeys(month, query));
  }
  return keys
    .filter((key) => overlaps(airnoteKeyRange(key), afterMs, beforeMs))
    .sort((a, b) => (airnoteKeyRange(b)?.endMs ?? 0) - (airnoteKeyRange(a)?.endMs ?? 0));
}

/** Airnote PM readings from the public Blues event archive. */
export async function airnoteReadings(query: AirnoteReadingsQuery = {}): Promise<SafecastAirReading[]> {
  const now = nowOf(query);
  const capturedAfter = ts(query.capturedAfter) ?? (now - DEFAULT_MAX_AGE_MS);
  const maxObjects = query.maxObjects ?? DEFAULT_READINGS_MAX_OBJECTS;
  const parameter = resolveAirnoteParameter(query.parameter);
  const rows: SafecastAirReading[] = [];
  const keys = await recentAirnoteKeys(query, capturedAfter, now);
  for (const key of keys.slice(0, maxObjects)) {
    for (const event of parseAirnoteObject(await fetchAirnoteObject(key, query))) {
      const reading = normalizeAirnoteEvent(event, parameter);
      if (!reading) continue;
      if (reading.t <= capturedAfter || reading.t > now) continue;
      if (!inPlace(reading, query)) continue;
      rows.push(reading);
    }
  }
  return rows;
}

/** Latest Airnote PM reading per device near a point. */
export async function airnote(query: AirnoteQuery): Promise<SafecastAirReading[]> {
  const now = nowOf(query);
  const maxAge = query.maxAgeMs ?? DEFAULT_MAX_AGE_MS;
  const latest = new Map<string, SafecastAirReading>();
  const rows = await airnoteReadings({
    ...query,
    capturedAfter: new Date(now - maxAge).toISOString(),
    distanceM: query.distanceM ?? DEFAULT_DISTANCE_M,
    maxObjects: query.maxObjects ?? DEFAULT_LIVE_MAX_OBJECTS,
  });
  for (const reading of rows) {
    if (now - reading.t > maxAge) continue;
    const key = reading.deviceId ?? `${reading.lat.toFixed(3)},${reading.lon.toFixed(3)}`;
    const prev = latest.get(key);
    if (prev && prev.t >= reading.t) continue;
    latest.set(key, reading);
  }
  return [...latest.values()];
}

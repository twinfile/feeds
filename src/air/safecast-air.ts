import { CITATIONS, SOURCES } from '../catalog.js';
import { listS3ObjectKeys, listS3ObjectPage, s3ObjectUrl } from '../civic/s3.js';
import { FeedError } from '../error.js';
import { getText, nowOf } from '../http.js';
import { compact, distKm, inBounds, ts } from '../parse.js';
import type { SafecastAirReading } from '../types/air.js';
import type { Bounds, FeedIo, Point } from '../types/record.js';
import { airnote } from './airnote.js';

export const SAFECAST_AIR_PM25_FIELDS = [
  'pms_pm02_5',
  'opc_pm02_5',
  'pms_pm01_0',
  'opc_pm01_0',
  'pms_pm10_0',
  'opc_pm10_0',
] as const;

const DEFAULT_UNIT = 'µg/m³';
const DEFAULT_DISTANCE_M = 50_000;
const DEFAULT_MAX_AGE_MS = 14 * 864e5;
const DEFAULT_LIVE_MAX_OBJECTS = 48;
const DEFAULT_READINGS_MAX_OBJECTS = 120;
const DAY_MS = 86_400_000;

export interface SafecastAirListQuery extends FeedIo {
  bucket?: string;
  prefix?: string;
  region?: string;
  scanFrom?: string;
  earliestYear?: number;
}

export interface SafecastAirReadingsQuery extends SafecastAirListQuery {
  capturedAfter?: string;
  parameter?: string;
  maxObjects?: number;
  lookbackDays?: number;
  at?: Point;
  bounds?: Bounds;
  distanceM?: number;
}

export interface SafecastAirQuery extends SafecastAirListQuery {
  at: Point;
  bounds?: Bounds;
  distanceM?: number;
  maxAgeMs?: number;
  parameter?: string;
  maxObjects?: number;
}

function bucketOf(query: SafecastAirListQuery): string {
  return query.bucket ?? String(SOURCES.safecastAir.bucket);
}

function prefixOf(query: SafecastAirListQuery): string {
  return query.prefix ?? String(SOURCES.safecastAir.prefix);
}

function regionOf(query: SafecastAirListQuery): string {
  return query.region ?? String(SOURCES.safecastAir.region);
}

function listQuery(query: SafecastAirListQuery) {
  return {
    bucket: bucketOf(query),
    region: regionOf(query),
    ...query,
  };
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function daysInUtcMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function dayIso(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

async function prefixHasObjects(prefix: string, query: SafecastAirListQuery): Promise<boolean> {
  const page = await listS3ObjectPage({
    ...listQuery(query),
    prefix,
    maxKeys: 1,
  });
  return page.keys.length > 0;
}

/** Safecast Air ingest object keys for one UTC day. */
export async function listSafecastAirDayKeys(dayIsoValue: string, query: SafecastAirListQuery = {}): Promise<string[]> {
  return listS3ObjectKeys({
    ...listQuery(query),
    prefix: safecastAirDayPrefix(dayIsoValue, prefixOf(query)),
  });
}

export function safecastAirObjectUrl(
  key: string,
  bucket: string = String(SOURCES.safecastAir.bucket),
  region: string = String(SOURCES.safecastAir.region),
): string {
  return s3ObjectUrl(bucket, key, region);
}

/** Raw Safecast Air ingest object text. */
export async function fetchSafecastAirObject(key: string, query: SafecastAirListQuery = {}): Promise<string> {
  return getText(safecastAirObjectUrl(key, bucketOf(query), regionOf(query)), {
    ...query,
    timeoutMs: query.timeoutMs ?? 40_000,
    maxBytes: query.maxBytes ?? 40_000_000,
  });
}

async function newestDayInMonth(
  year: number,
  month: number,
  lastDay: number,
  query: SafecastAirListQuery,
): Promise<string | undefined> {
  for (let day = lastDay; day >= 1; day -= 1) {
    const probe = `${year}-${pad2(month)}-${pad2(day)}`;
    const keys = await listSafecastAirDayKeys(probe, query);
    if (keys.length > 0) return probe;
  }
  return undefined;
}

/** Newest UTC day whose Safecast Air ingest prefix has objects. */
export async function safecastAirScanStartDay(query: SafecastAirListQuery = {}): Promise<string> {
  const scanFrom = query.scanFrom?.trim();
  if (scanFrom) return scanFrom;
  const now = new Date(nowOf(query));
  const earliestYear = query.earliestYear ?? 2017;
  const prefix = prefixOf(query);
  for (let year = now.getUTCFullYear(); year >= earliestYear; year -= 1) {
    const lastMonth = year === now.getUTCFullYear() ? now.getUTCMonth() + 1 : 12;
    for (let month = lastMonth; month >= 1; month -= 1) {
      const monthPrefix = `${prefix}${year}-${pad2(month)}-`;
      if (!(await prefixHasObjects(monthPrefix, query))) continue;
      const lastDay = year === now.getUTCFullYear() && month === now.getUTCMonth() + 1
        ? now.getUTCDate()
        : daysInUtcMonth(year, month);
      const found = await newestDayInMonth(year, month, lastDay, query);
      if (found) return found;
    }
  }
  return now.toISOString().slice(0, 10);
}

function parseEnvelopeChunk(chunk: string): Record<string, unknown> | null {
  try {
    const envelope = JSON.parse(chunk) as Record<string, unknown>;
    const payloadRaw = envelope.payload;
    if (payloadRaw == null) return null;
    if (typeof payloadRaw === 'string') return JSON.parse(payloadRaw) as Record<string, unknown>;
    if (typeof payloadRaw === 'object') return payloadRaw as Record<string, unknown>;
    return null;
  } catch {
    return null;
  }
}

/** Payload objects from one Safecast Air ingest archive body. */
export function parseSafecastAirObject(body: string): Record<string, unknown>[] {
  const rows: Record<string, unknown>[] = [];
  for (const chunk of body.split('\n\n')) {
    const trimmed = chunk.trim();
    if (!trimmed) continue;
    const payload = parseEnvelopeChunk(trimmed);
    if (payload) rows.push(payload);
  }
  return rows;
}

export function resolveSafecastAirParameter(preferred?: string): string {
  const trimmed = preferred?.trim();
  if (trimmed && (SAFECAST_AIR_PM25_FIELDS as readonly string[]).includes(trimmed)) return trimmed;
  return trimmed || 'pms_pm02_5';
}

function pickPmValue(payload: Record<string, unknown>, parameter: string): number | null {
  const primary = payload[parameter];
  if (typeof primary === 'number' && Number.isFinite(primary)) return primary;
  for (const fallback of SAFECAST_AIR_PM25_FIELDS) {
    if (fallback === parameter) continue;
    const value = payload[fallback];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return null;
}

function coord(payload: Record<string, unknown>, named: 'loc_lat' | 'loc_lon', index: 0 | 1): number | null {
  if (typeof payload[named] === 'number') return payload[named];
  if (Array.isArray(payload.loc) && typeof payload.loc[index] === 'number') return payload.loc[index];
  return null;
}

function deviceIdOf(payload: Record<string, unknown>): string | undefined {
  if (typeof payload.device_urn === 'string' && payload.device_urn) return payload.device_urn;
  if (typeof payload.device === 'number' && Number.isFinite(payload.device)) return String(payload.device);
  if (typeof payload.device_sn === 'string' && payload.device_sn) return payload.device_sn;
  return undefined;
}

/** One Safecast Air ingest payload as a lat/lon PM reading. */
export function normalizeSafecastAirPayload(
  payload: Record<string, unknown>,
  parameter: string = resolveSafecastAirParameter(),
): SafecastAirReading | null {
  const value = pickPmValue(payload, parameter);
  if (value == null) return null;
  const lat = coord(payload, 'loc_lat', 0);
  const lon = coord(payload, 'loc_lon', 1);
  if (lat == null || lon == null || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const capturedAt =
    (typeof payload.when_captured === 'string' && payload.when_captured) ||
    (typeof payload.captured_at === 'string' && payload.captured_at) ||
    (typeof payload.service_uploaded === 'string' && payload.service_uploaded) ||
    null;
  const t = ts(capturedAt);
  if (!capturedAt || t == null) return null;
  const deviceId = deviceIdOf(payload);
  const id =
    (typeof payload.service_md5 === 'string' && payload.service_md5) ||
    (deviceId ? `${deviceId}:${capturedAt}` : null) ||
    `${lat},${lon}:${capturedAt}:${value}`;
  return compact({
    id,
    t,
    basis: 'observed' as const,
    citation: CITATIONS.safecastAir,
    lat,
    lon,
    value,
    unit: DEFAULT_UNIT,
    capturedAt,
    parameter,
    deviceId,
  });
}

export function safecastAirDayPrefix(dayIsoValue: string, prefix: string = String(SOURCES.safecastAir.prefix)): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dayIsoValue)) throw new FeedError(`invalid Safecast Air day ${dayIsoValue}`, 'safecastAir');
  return `${prefix}${dayIsoValue}/`;
}

function inPlace(reading: SafecastAirReading, query: SafecastAirReadingsQuery): boolean {
  if (query.bounds && !inBounds(reading.lat, reading.lon, query.bounds)) return false;
  if (!query.at) return true;
  const distanceM = query.distanceM ?? (query.bounds ? undefined : DEFAULT_DISTANCE_M);
  if (distanceM == null) return true;
  return distKm(query.at.lat, query.at.lon, reading.lat, reading.lon) * 1000 <= distanceM;
}

async function walkSafecastAirDays(
  startDay: string,
  dayCount: number,
  query: SafecastAirReadingsQuery,
  onReading: (reading: SafecastAirReading) => void,
): Promise<void> {
  const maxObjects = query.maxObjects ?? DEFAULT_READINGS_MAX_OBJECTS;
  const startMs = Date.parse(`${startDay}T00:00:00.000Z`);
  const parameter = resolveSafecastAirParameter(query.parameter);
  const capturedAfter = ts(query.capturedAfter);
  let objectsRead = 0;
  for (let offset = 0; offset < dayCount; offset += 1) {
    if (objectsRead >= maxObjects) break;
    const keys = await listSafecastAirDayKeys(dayIso(startMs - offset * DAY_MS), query);
    if (keys.length === 0) continue;
    for (const key of [...keys].reverse()) {
      if (objectsRead >= maxObjects) break;
      objectsRead += 1;
      const body = await fetchSafecastAirObject(key, query);
      for (const payload of parseSafecastAirObject(body)) {
        const reading = normalizeSafecastAirPayload(payload, parameter);
        if (!reading) continue;
        if (capturedAfter != null && reading.t <= capturedAfter) continue;
        if (!inPlace(reading, query)) continue;
        onReading(reading);
      }
    }
  }
}

function lookbackDaysOf(query: SafecastAirReadingsQuery, startDay: string): number {
  if (query.lookbackDays && query.lookbackDays > 0) return Math.floor(query.lookbackDays);
  if (!query.capturedAfter) return 14;
  const startMs = Date.parse(`${startDay}T00:00:00.000Z`);
  const afterMs = Date.parse(query.capturedAfter);
  if (!Number.isFinite(startMs) || !Number.isFinite(afterMs)) return 14;
  return Math.max(1, Math.ceil((startMs - afterMs) / DAY_MS) + 1);
}

/** Safecast Air PM readings from the public ingest archive. */
export async function safecastAirReadings(query: SafecastAirReadingsQuery = {}): Promise<SafecastAirReading[]> {
  const startDay = await safecastAirScanStartDay(query);
  const rows: SafecastAirReading[] = [];
  await walkSafecastAirDays(startDay, lookbackDaysOf(query, startDay), query, (reading) => {
    rows.push(reading);
  });
  return rows;
}

function latestByDevice(rows: SafecastAirReading[]): SafecastAirReading[] {
  const latest = new Map<string, SafecastAirReading>();
  for (const reading of rows) {
    const key = reading.deviceId ?? `${reading.lat.toFixed(3)},${reading.lon.toFixed(3)}`;
    const prev = latest.get(key);
    if (prev && prev.t >= reading.t) continue;
    latest.set(key, reading);
  }
  return [...latest.values()];
}

async function safecastAirFromIngest(query: SafecastAirQuery): Promise<SafecastAirReading[]> {
  const now = nowOf(query);
  const maxAge = query.maxAgeMs ?? DEFAULT_MAX_AGE_MS;
  const capturedAfter = new Date(now - maxAge).toISOString();
  const rows: SafecastAirReading[] = [];
  await walkSafecastAirDays(
    dayIso(now),
    Math.max(1, Math.ceil(maxAge / DAY_MS) + 1),
    {
      ...query,
      capturedAfter,
      distanceM: query.distanceM ?? DEFAULT_DISTANCE_M,
      maxObjects: query.maxObjects ?? DEFAULT_LIVE_MAX_OBJECTS,
    },
    (reading) => {
      if (now - reading.t > maxAge) return;
      rows.push(reading);
    },
  );
  return rows;
}

/** Latest PM reading per device from Safecast ingest and Airnote archives. */
export async function safecastAir(query: SafecastAirQuery): Promise<SafecastAirReading[]> {
  const [ingest, notes] = await Promise.all([
    safecastAirFromIngest(query),
    airnote({
      at: query.at,
      bounds: query.bounds,
      distanceM: query.distanceM,
      maxAgeMs: query.maxAgeMs,
      parameter: query.parameter,
      fetch: query.fetch,
      now: query.now,
      userAgent: query.userAgent,
      timeoutMs: query.timeoutMs,
      headers: query.headers,
      maxBytes: query.maxBytes,
    }),
  ]);
  return latestByDevice([...ingest, ...notes]);
}

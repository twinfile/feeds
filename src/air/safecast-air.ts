import { SOURCES } from '../catalog.js';
import { listS3ObjectKeys, s3ObjectUrl } from '../civic/s3.js';
import { FeedError } from '../error.js';
import { getText, nowOf } from '../http.js';
import type { SafecastAirReading } from '../types/air.js';
import type { FeedIo } from '../types/record.js';

export const SAFECAST_AIR_PM25_FIELDS = [
  'pms_pm02_5',
  'opc_pm02_5',
  'pms_pm01_0',
  'opc_pm01_0',
  'pms_pm10_0',
  'opc_pm10_0',
] as const;

const DEFAULT_UNIT = 'µg/m³';
const SCAN_MONTHS = ['12', '09', '06', '03'] as const;

export interface SafecastAirListQuery extends FeedIo {
  bucket?: string;
  prefix?: string;
  region?: string;
  scanFrom?: string;
  earliestYear?: number;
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

/** Safecast Air ingest object keys for one UTC day. */
export async function listSafecastAirDayKeys(dayIso: string, query: SafecastAirListQuery = {}): Promise<string[]> {
  return listS3ObjectKeys({
    ...listQuery(query),
    prefix: safecastAirDayPrefix(dayIso, prefixOf(query)),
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

/** Newest UTC day whose Safecast Air ingest prefix has objects. */
export async function safecastAirScanStartDay(query: SafecastAirListQuery = {}): Promise<string> {
  const scanFrom = query.scanFrom?.trim();
  if (scanFrom) return scanFrom;
  const now = new Date(nowOf(query));
  const earliestYear = query.earliestYear ?? 2017;
  for (let year = now.getUTCFullYear(); year >= earliestYear; year -= 1) {
    for (const month of SCAN_MONTHS) {
      const probe = `${year}-${month}-01`;
      const keys = await listSafecastAirDayKeys(probe, query);
      if (keys.length > 0) return probe;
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
  if (!capturedAt) return null;
  const id =
    (typeof payload.service_md5 === 'string' && payload.service_md5) ||
    (typeof payload.device_urn === 'string' && payload.device_urn
      ? `${payload.device_urn}:${capturedAt}`
      : null) ||
    `${lat},${lon}:${capturedAt}:${value}`;
  return { id, lat, lon, value, unit: DEFAULT_UNIT, capturedAt, parameter };
}

export function safecastAirDayPrefix(dayIso: string, prefix: string = String(SOURCES.safecastAir.prefix)): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dayIso)) throw new FeedError(`invalid Safecast Air day ${dayIso}`, 'safecastAir');
  return `${prefix}${dayIso}/`;
}

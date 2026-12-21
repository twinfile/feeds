import { fill, SOURCES } from '../catalog.js';
import { listS3ObjectKeys } from '../civic/s3.js';
import { getText } from '../http.js';
import type { FeedIo } from '../types/record.js';

export interface SafecastAirListQuery extends FeedIo {
  bucket?: string;
  prefix?: string;
}

function bucketOf(query: SafecastAirListQuery): string {
  return query.bucket ?? String(SOURCES.safecastAir.bucket);
}

function prefixOf(query: SafecastAirListQuery): string {
  return query.prefix ?? String(SOURCES.safecastAir.prefix);
}

/** Safecast Air ingest object keys for one UTC day. */
export async function listSafecastAirDayKeys(dayIso: string, query: SafecastAirListQuery = {}): Promise<string[]> {
  return listS3ObjectKeys({
    bucket: bucketOf(query),
    prefix: `${prefixOf(query)}${dayIso}/`,
    ...query,
  });
}

export function safecastAirObjectUrl(key: string, bucket: string = String(SOURCES.safecastAir.bucket)): string {
  return fill(SOURCES.safecastAir.object, { bucket, key: key.replace(/^\/+/, '') }, false);
}

/** Raw Safecast Air ingest object text. */
export async function fetchSafecastAirObject(key: string, query: SafecastAirListQuery = {}): Promise<string> {
  return getText(safecastAirObjectUrl(key, bucketOf(query)), {
    ...query,
    timeoutMs: query.timeoutMs ?? 40_000,
    maxBytes: query.maxBytes ?? 40_000_000,
  });
}

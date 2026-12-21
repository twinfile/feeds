import { fill, SOURCES } from '../catalog.js';
import { FeedError } from '../error.js';
import { getBytes } from '../http.js';
import type { FeedIo } from '../types/record.js';

const ISO3_RE = /^[A-Z]{3}$/;

export interface WorldPopRasterQuery extends FeedIo {
  iso3: string;
  year?: number;
}

export function normalizeWorldPopIso3(iso3: string): string {
  const code = iso3.trim().toUpperCase();
  if (!ISO3_RE.test(code)) throw new FeedError(`invalid ISO3 country code ${iso3}`, 'worldpop');
  return code;
}

export function worldPopRasterUrl(iso3: string, year = 2020): string {
  const code = normalizeWorldPopIso3(iso3);
  return fill(SOURCES.worldpop.constrained, { year, iso3: code, iso3Lower: code.toLowerCase() }, false);
}

/** WorldPop constrained BSGM GeoTIFF bytes for one country and year. */
export async function fetchWorldPopRaster(query: WorldPopRasterQuery): Promise<Uint8Array> {
  return getBytes(worldPopRasterUrl(query.iso3, query.year ?? 2020), {
    ...query,
    timeoutMs: query.timeoutMs ?? 120_000,
    maxBytes: query.maxBytes ?? 200_000_000,
  });
}

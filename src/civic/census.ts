import { fill, SOURCES, withQuery } from '../catalog.js';
import { FeedError } from '../error.js';
import { getBytes, getJson, getText, httpStatus } from '../http.js';
import type { FeedIo } from '../types/record.js';

export interface CensusTableQuery extends FeedIo {
  get: string;
  for: string;
  in?: string;
  apiKey?: string;
  year?: string;
  vintage?: string;
}

export type TigerLayer = 'zcta' | 'tract' | 'place' | 'county' | 'state';

function censusKey(apiKey?: string): string | undefined {
  const key = apiKey?.trim();
  return key || undefined;
}

export function censusAcs5Url(year = '2023'): string {
  return fill(SOURCES.census.acs5, { year }, false);
}

export function censusPepComponentsUrl(vintage = '2019'): string {
  return fill(SOURCES.census.pep, { vintage }, false);
}

export function buildCensusAcsUrl(query: CensusTableQuery): string {
  return withQuery(censusAcs5Url(query.year), {
    get: query.get,
    for: query.for,
    in: query.in,
    key: censusKey(query.apiKey),
  });
}

export function buildCensusPepUrl(query: CensusTableQuery): string {
  return withQuery(censusPepComponentsUrl(query.vintage), {
    get: query.get,
    for: query.for,
    in: query.in,
    key: censusKey(query.apiKey),
  });
}

async function fetchCensusTable(url: string, io: FeedIo): Promise<unknown> {
  return getJson(url, { ...io, timeoutMs: io.timeoutMs ?? 40_000, maxBytes: io.maxBytes ?? 80_000_000 });
}

/** Census ACS/PEP JSON table as header-keyed rows. */
export function censusTableRows(payload: unknown): Record<string, string>[] {
  if (!Array.isArray(payload) || payload.length < 2) return [];
  const header = payload[0];
  if (!Array.isArray(header)) return [];
  const headers = header.map((cell) => String(cell));
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < payload.length; i++) {
    const values = payload[i];
    if (!Array.isArray(values)) continue;
    const row: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) row[headers[j]!] = String(values[j] ?? '');
    rows.push(row);
  }
  return rows;
}

/** Census ACS 5-year table rows as the provider JSON array. */
export async function fetchCensusAcs(query: CensusTableQuery): Promise<unknown> {
  return fetchCensusTable(buildCensusAcsUrl(query), query);
}

/** Census PEP components table rows as the provider JSON array. */
export async function fetchCensusPep(query: CensusTableQuery): Promise<unknown> {
  return fetchCensusTable(buildCensusPepUrl(query), query);
}

export function censusGeocoderUrl(lng: number, lat: number): string {
  return withQuery(SOURCES.census.geocoder, {
    x: lng,
    y: lat,
    benchmark: 'Public_AR_Census2020',
    vintage: 'Census2020_Census2020',
    layers: 'tracts',
    format: 'json',
  });
}

/** Census Bureau coordinate geocoder payload. */
export async function fetchCensusGeocode(lng: number, lat: number, io: FeedIo = {}): Promise<unknown> {
  return getJson(censusGeocoderUrl(lng, lat), io);
}

export function tigerZipUrl(layer: TigerLayer, year: string, stateFips?: string): string {
  if (layer === 'zcta') return fill(SOURCES.census.tigerZcta, { year }, false);
  if (layer === 'county') return fill(SOURCES.census.tigerCounty, { year }, false);
  if (layer === 'state') return fill(SOURCES.census.tigerState, { year }, false);
  if (!stateFips?.trim()) throw new FeedError(`${layer} download requires a state FIPS`, 'census');
  const fp = stateFips.trim().padStart(2, '0');
  if (layer === 'place') return fill(SOURCES.census.tigerPlace, { year, fp }, false);
  return fill(SOURCES.census.tigerTract, { year, fp }, false);
}

export function lodesWacUrl(stateAbbr: string, year: number): string {
  const state = stateAbbr.trim().toLowerCase();
  return fill(SOURCES.lodes.wac, { state, year }, false);
}

/** LODES WAC gzip bytes, or null when the state/year file is missing. */
export async function fetchLodesWac(stateAbbr: string, year: number, io: FeedIo = {}): Promise<Uint8Array | null> {
  try {
    return await getBytes(lodesWacUrl(stateAbbr, year), {
      ...io,
      timeoutMs: io.timeoutMs ?? 60_000,
      maxBytes: io.maxBytes ?? 80_000_000,
    });
  } catch (err) {
    if (httpStatus(err) === 404) return null;
    throw err;
  }
}

export function irsCountyMigrationUrls(vintage: string): { inflowUrl: string; outflowUrl: string } {
  return {
    inflowUrl: fill(SOURCES.irs.countyInflow, { vintage }, false),
    outflowUrl: fill(SOURCES.irs.countyOutflow, { vintage }, false),
  };
}

export async function fetchIrsCsv(url: string, io: FeedIo = {}): Promise<string> {
  return getText(url, { ...io, timeoutMs: io.timeoutMs ?? 40_000, maxBytes: io.maxBytes ?? 40_000_000 });
}

export async function fetchZipCentroidsCsv(io: FeedIo = {}): Promise<string> {
  return getText(SOURCES.census.zipCentroids, {
    ...io,
    timeoutMs: io.timeoutMs ?? 40_000,
    maxBytes: io.maxBytes ?? 20_000_000,
  });
}

export function cdcSviCsvUrls(): string[] {
  return [SOURCES.cdcSvi.csv, SOURCES.cdcSvi.csvApi];
}

/** CDC/ATSDR SVI 2022 US tract CSV from the public archive mirrors. */
export async function fetchCdcSviCsv(io: FeedIo = {}): Promise<string> {
  const failures: string[] = [];
  for (const url of cdcSviCsvUrls()) {
    try {
      return await getText(url, {
        ...io,
        timeoutMs: io.timeoutMs ?? 120_000,
        maxBytes: io.maxBytes ?? 80_000_000,
      });
    } catch (err) {
      failures.push(`${url} (${err instanceof Error ? err.message : String(err)})`);
    }
  }
  throw new FeedError(`CDC SVI CSV download failed: ${failures.join('; ')}`, 'cdcSvi');
}

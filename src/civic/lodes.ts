import { gunzipSync } from 'node:zlib';
import { FeedError } from '../error.js';
import type { CountyLodesJobs } from '../types/civic.js';
import type { FeedIo } from '../types/record.js';
import { fetchLodesWac } from './census.js';

export const LODES_DEFAULT_YEAR = 2022;

/** US states + DC — LODES publishes WAC by state postal code. */
export const LODES_STATE_ABBRS = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'DC', 'FL',
  'GA', 'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME',
  'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH',
  'NJ', 'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI',
  'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
] as const;

export interface CountyLodesJobsQuery extends FeedIo {
  year?: number;
  states?: readonly string[];
}

export function resolveLodesYear(raw?: string | number): number {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 2010 || raw > 2030) {
      throw new FeedError(`Invalid LODES year ${raw}`, 'lodes');
    }
    return raw;
  }
  const trimmed = raw?.trim();
  const year = trimmed ? Number(trimmed) : LODES_DEFAULT_YEAR;
  if (!Number.isFinite(year) || year < 2010 || year > 2030) {
    throw new FeedError(`Invalid LODES year ${raw ?? ''}`, 'lodes');
  }
  return year;
}

export function countyFipsFromWGeocode(wGeocode: string): string | null {
  const trimmed = wGeocode.trim();
  if (trimmed.length < 5) return null;
  return trimmed.slice(0, 5);
}

export function parseLodesWacLine(line: string, headerIndex: Map<string, number>): number | null {
  if (!line.trim()) return null;
  const cells = line.split(',');
  const wGeocodeIdx = headerIndex.get('w_geocode');
  const jobsIdx = headerIndex.get('c000');
  if (wGeocodeIdx == null || jobsIdx == null) return null;
  const wGeocode = cells[wGeocodeIdx]?.trim();
  const jobsRaw = cells[jobsIdx]?.trim();
  if (!wGeocode || !jobsRaw) return null;
  const jobs = Number(jobsRaw);
  if (!Number.isFinite(jobs) || jobs < 0) return null;
  return jobs;
}

/** Aggregate LODES WAC block codes to county FIPS job totals. */
export function aggregateLodesWacLines(lines: Iterable<string>, vintage: string): CountyLodesJobs[] {
  const iterator = lines[Symbol.iterator]();
  const first = iterator.next();
  const headerLine = first.value;
  if (first.done || !headerLine) return [];
  const headers = headerLine.split(',').map((cell: string) => cell.trim().toLowerCase());
  const headerIndex = new Map<string, number>(headers.map((header: string, index: number) => [header, index]));
  const totals = new Map<string, number>();
  let row = iterator.next();
  while (!row.done) {
    const line = row.value;
    row = iterator.next();
    if (!line) continue;
    const cells = line.split(',');
    const wGeocodeIdx = headerIndex.get('w_geocode');
    const jobsIdx = headerIndex.get('c000');
    if (typeof wGeocodeIdx !== 'number' || typeof jobsIdx !== 'number') continue;
    const wGeocode = cells[wGeocodeIdx] ?? '';
    const jobsRaw = cells[jobsIdx] ?? '';
    const fips = countyFipsFromWGeocode(wGeocode.trim());
    const jobs = Number(jobsRaw.trim());
    if (!fips || !Number.isFinite(jobs) || jobs < 0) continue;
    totals.set(fips, (totals.get(fips) ?? 0) + jobs);
  }
  return [...totals.entries()]
    .map(([fips, totalJobs]) => ({ fips, totalJobs, vintage }))
    .sort((a, b) => a.fips.localeCompare(b.fips));
}

/** LODES workplace jobs aggregated to county FIPS. */
export async function countyLodesJobs(query: CountyLodesJobsQuery = {}): Promise<CountyLodesJobs[]> {
  const year = resolveLodesYear(query.year);
  const states = query.states?.length ? query.states : LODES_STATE_ABBRS;
  const totals = new Map<string, number>();
  for (const stateAbbr of states) {
    const gz = await fetchLodesWac(stateAbbr, year, query);
    if (!gz) continue;
    const lines = gunzipSync(gz).toString('utf8').split(/\r?\n/);
    for (const row of aggregateLodesWacLines(lines, String(year))) {
      totals.set(row.fips, (totals.get(row.fips) ?? 0) + row.totalJobs);
    }
  }
  return [...totals.entries()]
    .map(([fips, totalJobs]) => ({ fips, totalJobs, vintage: String(year) }))
    .sort((a, b) => a.fips.localeCompare(b.fips));
}

import { csv } from '../parse.js';
import type { CountyAcsMobility, CountyIrsMigration, CountyPepMigration } from '../types/civic.js';
import type { FeedIo } from '../types/record.js';
import { censusTableRows, fetchCensusAcs, fetchCensusPep, fetchIrsCsv, irsCountyMigrationUrls } from './census.js';
import { CENSUS_ACS_DEFAULT_YEAR, CENSUS_PEP_DEFAULT_VINTAGE } from './demographics.js';

export const CENSUS_MIGRATION_ACS_VARS = [
  'B07003_001E',
  'B07003_004E',
  'B07003_010E',
  'B07003_013E',
  'B07003_016E',
] as const;

export const IRS_MIGRATION_DEFAULT_VINTAGE = '2223';

export interface CountyPepMigrationQuery extends FeedIo {
  apiKey?: string;
  vintage?: string;
}

export interface CountyAcsMobilityQuery extends FeedIo {
  apiKey?: string;
  year?: string;
}

export interface CountyIrsMigrationQuery extends FeedIo {
  vintage?: string;
}

function parseCount(raw: string | undefined): number | null {
  if (raw === undefined || raw.trim() === '') return null;
  const value = Number(raw);
  if (!Number.isFinite(value)) return null;
  return value;
}

function parseAcsCount(row: Record<string, string>, key: string): number | null {
  const raw = row[key];
  if (raw === undefined) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

function countyFips(row: Record<string, string>): string | null {
  const state = row.state?.padStart(2, '0');
  const county = row.county?.padStart(3, '0');
  if (!state || !county) return null;
  return `${state}${county}`;
}

/** Parse one Census PEP county migration row. */
export function parseCountyPepMigrationRow(row: Record<string, string>): CountyPepMigration | null {
  const fips = countyFips(row);
  if (!fips) return null;
  const domesticMig = parseCount(row.DOMESTICMIG) ?? 0;
  const internationalMig = parseCount(row.INTERNATIONALMIG) ?? 0;
  const netMig = parseCount(row.NETMIG) ?? domesticMig + internationalMig;
  const pop = parseCount(row.POPESTIMATE ?? row.POP) ?? 0;
  return { fips, pop, domesticMig, internationalMig, netMig };
}

/** Parse one ACS B07003 county mobility row. */
export function parseCountyAcsMobilityRow(row: Record<string, string>): CountyAcsMobility | null {
  const fips = countyFips(row);
  if (!fips) return null;
  const pop = parseAcsCount(row, 'B07003_001E');
  const sameHouse = parseAcsCount(row, 'B07003_004E');
  if (!pop || pop <= 0 || sameHouse == null || sameHouse > pop) return null;
  const inbound =
    (parseAcsCount(row, 'B07003_010E') ?? 0) +
    (parseAcsCount(row, 'B07003_013E') ?? 0) +
    (parseAcsCount(row, 'B07003_016E') ?? 0);
  return { fips, pop, sameHouse, inbound };
}

function parseReturns(raw: string | undefined): number {
  if (!raw) return 0;
  const value = Number(String(raw).replace(/,/g, '').trim());
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

function isUsCountyFips(stateRaw: string | undefined, countyRaw: string | undefined): boolean {
  if (!stateRaw || !countyRaw) return false;
  const state = Number(stateRaw);
  const county = Number(countyRaw);
  if (!Number.isInteger(state) || !Number.isInteger(county)) return false;
  return state >= 1 && state <= 56 && county >= 1 && county <= 999;
}

function toFips(stateRaw: string, countyRaw: string): string {
  return `${String(stateRaw).padStart(2, '0')}${String(countyRaw).padStart(3, '0')}`;
}

function irsRows(text: string): Record<string, string>[] {
  return csv(text).map((row) => {
    const next: Record<string, string> = {};
    for (const [key, value] of Object.entries(row)) next[key.trim().toLowerCase()] = value.trim();
    return next;
  });
}

function aggregateIrsReturns(
  text: string,
  side: 'inflow' | 'outflow',
): CountyIrsMigration[] {
  const totals = new Map<string, number>();
  for (const row of irsRows(text)) {
    const destState = side === 'inflow' ? (row.y2_statefips ?? row.statefips) : row.y2_statefips;
    const destCounty = side === 'inflow' ? (row.y2_countyfips ?? row.countyfips) : row.y2_countyfips;
    const originState = side === 'outflow' ? (row.y1_statefips ?? row.statefips) : row.y1_statefips;
    const originCounty = side === 'outflow' ? (row.y1_countyfips ?? row.countyfips) : row.y1_countyfips;
    if (!isUsCountyFips(destState, destCounty) || !isUsCountyFips(originState, originCounty)) continue;
    const fips = side === 'inflow' ? toFips(destState!, destCounty!) : toFips(originState!, originCounty!);
    const returns = parseReturns(row.n1 ?? row.numberofreturns ?? row.returns);
    totals.set(fips, (totals.get(fips) ?? 0) + returns);
  }
  return [...totals.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([fips, returns]) =>
      side === 'inflow'
        ? { fips, inflowReturns: returns, outflowReturns: 0, netReturns: returns }
        : { fips, inflowReturns: 0, outflowReturns: returns, netReturns: -returns },
    );
}

/** Aggregate county inflow returns from countyinflow{vintage}.csv. */
export function parseIrsInflowCsv(text: string): CountyIrsMigration[] {
  return aggregateIrsReturns(text, 'inflow');
}

/** Aggregate county outflow returns from countyoutflow{vintage}.csv. */
export function parseIrsOutflowCsv(text: string): CountyIrsMigration[] {
  return aggregateIrsReturns(text, 'outflow');
}

export function mergeIrsInflowOutflow(
  inflowRows: CountyIrsMigration[],
  outflowRows: CountyIrsMigration[],
): CountyIrsMigration[] {
  const byFips = new Map<string, CountyIrsMigration>();
  for (const row of inflowRows) {
    byFips.set(row.fips, {
      fips: row.fips,
      inflowReturns: row.inflowReturns,
      outflowReturns: 0,
      netReturns: row.inflowReturns,
    });
  }
  for (const row of outflowRows) {
    const existing = byFips.get(row.fips) ?? {
      fips: row.fips,
      inflowReturns: 0,
      outflowReturns: 0,
      netReturns: 0,
    };
    existing.outflowReturns = row.outflowReturns;
    existing.netReturns = existing.inflowReturns - existing.outflowReturns;
    byFips.set(row.fips, existing);
  }
  return [...byFips.values()].sort((a, b) => a.fips.localeCompare(b.fips));
}

/** National Census PEP county net migration. */
export async function countyPepMigration(query: CountyPepMigrationQuery = {}): Promise<CountyPepMigration[]> {
  const payload = await fetchCensusPep({
    get: ['NAME', 'DOMESTICMIG', 'INTERNATIONALMIG', 'NETMIG'].join(','),
    for: 'county:*',
    in: 'state:*',
    vintage: query.vintage ?? CENSUS_PEP_DEFAULT_VINTAGE,
    apiKey: query.apiKey,
    fetch: query.fetch,
    now: query.now,
    userAgent: query.userAgent,
    timeoutMs: query.timeoutMs,
    headers: query.headers,
    maxBytes: query.maxBytes,
  });
  return censusTableRows(payload)
    .map(parseCountyPepMigrationRow)
    .filter((row): row is CountyPepMigration => row !== null);
}

/** National ACS B07003 county mobility. */
export async function countyAcsMobility(query: CountyAcsMobilityQuery = {}): Promise<CountyAcsMobility[]> {
  const payload = await fetchCensusAcs({
    get: ['NAME', ...CENSUS_MIGRATION_ACS_VARS].join(','),
    for: 'county:*',
    in: 'state:*',
    year: query.year ?? CENSUS_ACS_DEFAULT_YEAR,
    apiKey: query.apiKey,
    fetch: query.fetch,
    now: query.now,
    userAgent: query.userAgent,
    timeoutMs: query.timeoutMs,
    headers: query.headers,
    maxBytes: query.maxBytes,
  });
  return censusTableRows(payload)
    .map(parseCountyAcsMobilityRow)
    .filter((row): row is CountyAcsMobility => row !== null);
}

/** IRS SOI county inflow/outflow merged to net tax-return migration. */
export async function countyIrsMigration(query: CountyIrsMigrationQuery = {}): Promise<CountyIrsMigration[]> {
  const { inflowUrl, outflowUrl } = irsCountyMigrationUrls(query.vintage ?? IRS_MIGRATION_DEFAULT_VINTAGE);
  const [inflowText, outflowText] = await Promise.all([
    fetchIrsCsv(inflowUrl, query),
    fetchIrsCsv(outflowUrl, query),
  ]);
  return mergeIrsInflowOutflow(parseIrsInflowCsv(inflowText), parseIrsOutflowCsv(outflowText));
}

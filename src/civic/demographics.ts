import { CITATIONS } from '../catalog.js';
import { nowOf } from '../http.js';
import type { DemographicField, ZipDemographics } from '../types/civic.js';
import type { FeedIo } from '../types/record.js';
import { censusTableRows, fetchCensusAcs } from './census.js';

export const CENSUS_ACS_DEFAULT_YEAR = '2023';
export const CENSUS_PEP_DEFAULT_VINTAGE = '2019';
export const CENSUS_DEFAULT_FIELDS: DemographicField[] = ['basic', 'age', 'language'];

/** Census API variable groups by field type (≤50 vars per request). */
export const CENSUS_VARIABLES: Record<DemographicField, string[]> = {
  basic: [
    'B01001_001E',
    'B19013_001E',
    'B25064_001E',
    'B01002_001E',
    'B25003_001E',
    'B25003_002E',
    'B25003_003E',
    'B25077_001E',
  ],
  age: [
    'B01001_007E',
    'B01001_008E',
    'B01001_009E',
    'B01001_010E',
    'B01001_011E',
    'B01001_012E',
    'B01001_013E',
    'B01001_014E',
    'B01001_015E',
    'B01001_016E',
    'B01001_017E',
    'B01001_018E',
    'B01001_019E',
    'B01001_020E',
    'B01001_021E',
    'B01001_022E',
  ],
  language: [
    'C16001_001E',
    'C16001_003E',
    'C16001_004E',
    'C16001_005E',
    'C16001_006E',
    'C16001_007E',
    'C16001_008E',
    'C16001_009E',
    'C16001_010E',
    'C16001_011E',
    'C16001_012E',
    'C16001_013E',
    'C16001_014E',
    'C16001_015E',
    'C16001_016E',
    'C16001_017E',
    'C16001_018E',
    'C16001_019E',
    'C16001_020E',
    'C16001_021E',
    'C16001_022E',
    'C16001_023E',
    'C16001_024E',
    'C16001_025E',
    'C16001_026E',
  ],
  ethnicity: [
    'B02001_001E',
    'B02001_002E',
    'B02001_003E',
    'B02001_004E',
    'B02001_005E',
    'B02001_006E',
    'B02001_007E',
    'B02001_008E',
    'B03003_001E',
    'B03003_003E',
  ],
  internet: ['B28011_001E', 'B28011_002E', 'B28011_004E', 'B28011_008E'],
  commute: ['B08301_001E', 'B08301_003E', 'B08301_004E', 'B08301_010E', 'B08301_021E'],
  occupation: [
    'C24010_001E',
    'C24010_003E',
    'C24010_039E',
    'C24010_019E',
    'C24010_055E',
    'C24010_027E',
    'C24010_063E',
    'C24010_030E',
    'C24010_066E',
    'C24010_034E',
    'C24010_070E',
  ],
  phone: ['B28001_001E', 'B28001_002E', 'B28001_005E', 'B28001_006E', 'B28001_011E'],
  vehicles: [
    'B08201_001E',
    'B08201_002E',
    'B08201_003E',
    'B08201_004E',
    'B08201_005E',
    'B08201_006E',
  ],
};

export const ZIP_DEMOGRAPHIC_VARS = [
  'B01001_001E',
  'B19013_001E',
  'B25064_001E',
  'B01002_001E',
  'B25003_001E',
  'B25003_002E',
  'B25003_003E',
  'B02001_001E',
  'B02001_002E',
  'B02001_003E',
  'B02001_005E',
  'B03003_001E',
  'B03003_003E',
  'C16001_001E',
  'C16001_003E',
  'C16001_021E',
  'B25010_001E',
  'B15003_001E',
  'B15003_022E',
  'B15003_023E',
  'B15003_024E',
  'B15003_025E',
  'B11005_001E',
  'B11005_002E',
  'B08301_001E',
  'B08301_003E',
  'B08301_004E',
  'B08301_010E',
  'B08301_021E',
  'B28011_001E',
  'B28011_002E',
  'B28011_004E',
  'B28011_008E',
  'B28001_001E',
  'B28001_005E',
  'B28001_006E',
  'B28001_011E',
  'B08201_001E',
  'B08201_002E',
  'B08201_003E',
  'B08201_004E',
  'B08201_005E',
  'B08201_006E',
] as const;

export interface ZipDemographicsQuery extends FeedIo {
  zip: string;
  apiKey?: string;
  year?: string;
}

function pct(part?: number, total?: number): number | undefined {
  if (!Number.isFinite(part) || !Number.isFinite(total) || !total) return undefined;
  return Math.round((Number(part) / Number(total)) * 100);
}

function acsCount(row: Record<string, string>, key: string): number | undefined {
  const raw = row[key];
  if (raw === undefined) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function generationShares(row: Record<string, string>): Array<{ name: string; count: number }> {
  const band = (...keys: string[]) => 2 * keys.reduce((sum, key) => sum + (acsCount(row, key) ?? 0), 0);
  return [
    { name: 'Gen Z', count: band('B01001_007E', 'B01001_008E', 'B01001_009E', 'B01001_010E') },
    { name: 'Millennials', count: band('B01001_011E', 'B01001_012E', 'B01001_013E', 'B01001_014E') },
    { name: 'Gen X', count: band('B01001_015E', 'B01001_016E', 'B01001_017E', 'B01001_018E', 'B01001_019E') },
    { name: 'Boomers', count: band('B01001_020E', 'B01001_021E', 'B01001_022E') },
  ]
    .filter((g) => g.count > 0)
    .sort((a, b) => b.count - a.count);
}

/** Normalize one ACS ZIP row into civic demographic facts. */
export function parseZipDemographics(
  zip: string,
  row: Record<string, string>,
  now = Date.now(),
): ZipDemographics {
  const totalPop = acsCount(row, 'B01001_001E');
  const raceTotal = acsCount(row, 'B02001_001E');
  const hispanicTotal = acsCount(row, 'B03003_001E');
  const langTotal = acsCount(row, 'C16001_001E');
  const eduTotal = acsCount(row, 'B15003_001E');
  const hhTotal = acsCount(row, 'B11005_001E');
  const workers = acsCount(row, 'B08301_001E');
  const internetTotal = acsCount(row, 'B28011_001E');
  const phoneTotal = acsCount(row, 'B28001_001E');
  const vehiclesTotal = acsCount(row, 'B08201_001E');
  const generations = generationShares(row);
  const languages = [
    { name: 'Spanish', count: acsCount(row, 'C16001_003E') ?? 0 },
    { name: 'Chinese', count: acsCount(row, 'C16001_021E') ?? 0 },
  ]
    .filter((l) => l.count > 0)
    .sort((a, b) => b.count - a.count);
  const ethnicityShares = [
    { name: 'white', pct: pct(acsCount(row, 'B02001_002E'), raceTotal) ?? 0 },
    { name: 'black', pct: pct(acsCount(row, 'B02001_003E'), raceTotal) ?? 0 },
    { name: 'hispanic', pct: pct(acsCount(row, 'B03003_003E'), hispanicTotal) ?? 0 },
    { name: 'asian', pct: pct(acsCount(row, 'B02001_005E'), raceTotal) ?? 0 },
    { name: 'other', pct: 0 },
  ].sort((a, b) => b.pct - a.pct);
  const collegeNumerator =
    (acsCount(row, 'B15003_022E') ?? 0) +
    (acsCount(row, 'B15003_023E') ?? 0) +
    (acsCount(row, 'B15003_024E') ?? 0) +
    (acsCount(row, 'B15003_025E') ?? 0);

  return {
    id: `census:zip:${zip}`,
    t: now,
    basis: 'historical',
    citation: CITATIONS.census,
    zip,
    totalPopulation: totalPop ?? 0,
    totalHouseholds: hhTotal ?? 0,
    medianHouseholdIncome: acsCount(row, 'B19013_001E') ?? 0,
    medianRent: acsCount(row, 'B25064_001E') ?? 0,
    medianAge: acsCount(row, 'B01002_001E') ?? 0,
    avgHouseholdSize: acsCount(row, 'B25010_001E') ?? 0,
    renterOccupiedPct: pct(acsCount(row, 'B25003_003E'), acsCount(row, 'B25003_001E')) ?? 0,
    whitePct: pct(acsCount(row, 'B02001_002E'), raceTotal) ?? 0,
    blackPct: pct(acsCount(row, 'B02001_003E'), raceTotal) ?? 0,
    hispanicPct: pct(acsCount(row, 'B03003_003E'), hispanicTotal) ?? 0,
    asianPct: pct(acsCount(row, 'B02001_005E'), raceTotal) ?? 0,
    topEthnicity: ethnicityShares[0]?.name ?? 'other',
    topEthnicityPct: Math.round(ethnicityShares[0]?.pct ?? 0),
    secondEthnicity: ethnicityShares[1]?.name ?? 'other',
    secondEthnicityPct: Math.round(ethnicityShares[1]?.pct ?? 0),
    topGeneration: generations[0]?.name ?? '',
    topGenerationPct: pct(generations[0]?.count, totalPop) ?? 0,
    secondGeneration: generations[1]?.name ?? '',
    secondGenerationPct: pct(generations[1]?.count, totalPop) ?? 0,
    topLanguage: languages[0]?.name ?? '',
    topLanguagePct: pct(languages[0]?.count, langTotal) ?? 0,
    collegePct: pct(collegeNumerator, eduTotal) ?? 0,
    householdsWithChildrenPct: pct(acsCount(row, 'B11005_002E'), hhTotal) ?? 0,
    droveAlonePct: pct(acsCount(row, 'B08301_003E'), workers) ?? 0,
    carpoolPct: pct(acsCount(row, 'B08301_004E'), workers) ?? 0,
    publicTransitPct: pct(acsCount(row, 'B08301_010E'), workers) ?? 0,
    workFromHomePct: pct(acsCount(row, 'B08301_021E'), workers) ?? 0,
    workedFromHomePct: pct(acsCount(row, 'B08301_021E'), workers) ?? 0,
    broadbandPct: pct(acsCount(row, 'B28011_002E'), internetTotal) ?? 0,
    broadbandTypePct: pct(acsCount(row, 'B28011_002E'), internetTotal) ?? 0,
    cellularOnlyPct: pct(acsCount(row, 'B28011_004E'), internetTotal) ?? 0,
    noInternetPct: pct(acsCount(row, 'B28011_008E'), internetTotal) ?? 0,
    landlinePct: pct(acsCount(row, 'B28001_005E'), phoneTotal) ?? 0,
    cellphoneOnlyPct: pct(acsCount(row, 'B28001_006E'), phoneTotal) ?? 0,
    noPhonePct: pct(acsCount(row, 'B28001_011E'), phoneTotal) ?? 0,
    noVehiclePct: pct(acsCount(row, 'B08201_002E'), vehiclesTotal) ?? 0,
    oneVehiclePct: pct(acsCount(row, 'B08201_003E'), vehiclesTotal) ?? 0,
    twoOrMoreVehiclesPct:
      pct(
        (acsCount(row, 'B08201_004E') ?? 0) +
          (acsCount(row, 'B08201_005E') ?? 0) +
          (acsCount(row, 'B08201_006E') ?? 0),
        vehiclesTotal,
      ) ?? 0,
  };
}

/** ACS 5-year demographics for one ZIP Code Tabulation Area. */
export async function zipDemographics(query: ZipDemographicsQuery): Promise<ZipDemographics | null> {
  const zip = query.zip.trim();
  if (!/^\d{5}$/u.test(zip)) return null;
  const payload = await fetchCensusAcs({
    get: ZIP_DEMOGRAPHIC_VARS.join(','),
    for: `zip code tabulation area:${zip}`,
    apiKey: query.apiKey,
    year: query.year ?? CENSUS_ACS_DEFAULT_YEAR,
    fetch: query.fetch,
    now: query.now,
    userAgent: query.userAgent,
    timeoutMs: query.timeoutMs,
    headers: query.headers,
    maxBytes: query.maxBytes,
  });
  const row = censusTableRows(payload)[0];
  if (!row) return null;
  return parseZipDemographics(zip, row, nowOf(query));
}

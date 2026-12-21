import type { RecordMeta } from './record.js';

export type DemographicField =
  | 'basic'
  | 'age'
  | 'language'
  | 'ethnicity'
  | 'internet'
  | 'commute'
  | 'occupation'
  | 'phone'
  | 'vehicles';

export interface GisFeature extends RecordMeta {
  lat: number;
  lon: number;
  attributes: Record<string, unknown>;
}

export interface ZipDemographics extends RecordMeta {
  zip: string;
  totalPopulation: number;
  totalHouseholds: number;
  medianHouseholdIncome: number;
  medianRent: number;
  medianAge: number;
  avgHouseholdSize: number;
  renterOccupiedPct: number;
  whitePct: number;
  blackPct: number;
  hispanicPct: number;
  asianPct: number;
  topEthnicity: string;
  topEthnicityPct: number;
  secondEthnicity: string;
  secondEthnicityPct: number;
  topGeneration: string;
  topGenerationPct: number;
  secondGeneration: string;
  secondGenerationPct: number;
  topLanguage: string;
  topLanguagePct: number;
  collegePct: number;
  householdsWithChildrenPct: number;
  droveAlonePct: number;
  carpoolPct: number;
  publicTransitPct: number;
  workFromHomePct: number;
  workedFromHomePct: number;
  broadbandPct: number;
  broadbandTypePct: number;
  cellularOnlyPct: number;
  noInternetPct: number;
  landlinePct: number;
  cellphoneOnlyPct: number;
  noPhonePct: number;
  noVehiclePct: number;
  oneVehiclePct: number;
  twoOrMoreVehiclesPct: number;
}

export interface CountyPepMigration {
  fips: string;
  pop: number;
  domesticMig: number;
  internationalMig: number;
  netMig: number;
}

export interface CountyIrsMigration {
  fips: string;
  inflowReturns: number;
  outflowReturns: number;
  netReturns: number;
}

export interface CountyLodesJobs {
  fips: string;
  totalJobs: number;
  vintage: string;
}

export interface CountyAcsMobility {
  fips: string;
  pop: number;
  sameHouse: number;
  inbound: number;
}

export interface SviTract {
  geoid: string;
  state: string;
  county: string;
  location: string;
  rplThemes: number;
  rplTheme1: number;
  rplTheme2: number;
  rplTheme3: number;
  rplTheme4: number;
}

export interface RoadClosure extends RecordMeta {
  closureId: string;
  lat: number;
  lon: number;
  type?: string;
  work?: string;
  facility?: string;
  route?: string;
  direction?: string;
  place?: string;
  nearby?: string;
  lanes?: string;
  start?: number;
  end?: number;
  basisTime?: number;
}

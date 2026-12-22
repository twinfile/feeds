import type { RecordMeta } from './record.js';

export interface TideSample {
  t: number;
  levelM: number;
}

export interface Tide extends RecordMeta {
  station: string;
  levelMsl: number;
  trend: 'rising' | 'falling' | 'slack';
  rateMPerH: number;
  samples: TideSample[];
}

export interface TideDatums {
  station: string;
  mllwM: number;
  mslM: number;
  mhhwM: number;
}

export interface TideFloodLevels {
  station: string;
  minorM?: number;
  moderateM?: number;
  majorM?: number;
}

export interface TideHighLow {
  t: number;
  type: 'H' | 'L';
  levelM: number;
}

export interface TidePredictions extends RecordMeta {
  station: string;
  datum: string;
  samples: TideSample[];
  highLow: TideHighLow[];
}

export interface WaterTempSample {
  t: number;
  valueC: number;
}

export interface WaterTemperature extends RecordMeta {
  station: string;
  valueC: number;
  samples?: WaterTempSample[];
}

export interface HarborCurrentSample {
  t: number;
  speedMps: number;
  towardDeg: number;
}

export interface HarborCurrent extends RecordMeta {
  station: string;
  speedMps: number;
  towardDeg: number;
  samples?: HarborCurrentSample[];
}

export interface HarborWindSample {
  t: number;
  speedMps?: number;
  gustMps?: number;
  fromDeg?: number;
}

export interface HarborWind extends RecordMeta {
  station: string;
  speedMps?: number;
  gustMps?: number;
  fromDeg?: number;
  samples?: HarborWindSample[];
}

export interface RiverStageSample {
  t: number;
  stageFt: number;
}

export interface RiverGauge extends RecordMeta {
  station: string;
  name?: string;
  lat?: number;
  lon?: number;
  stageFt: number;
  flowCfs?: number;
  category: string;
  actionStageFt?: number;
  floodStageFt?: number;
  moderateStageFt?: number;
  majorStageFt?: number;
  samples?: RiverStageSample[];
}

export interface RiverFloodGauge extends RecordMeta {
  station: string;
  name: string;
  lat: number;
  lon: number;
  stageM: number;
  category: string;
  forecastPeakM?: number;
  forecastCategory?: string;
  forecastT?: number;
}

export interface WaterReading {
  param: string;
  value: number;
  unit: string;
}

export interface WaterGauge extends RecordMeta {
  name?: string;
  siteType?: string;
  lat: number;
  lon: number;
  readings: WaterReading[];
}

export interface FloodReading extends RecordMeta {
  measure: string;
  station?: string;
  value: number;
  unit?: string;
}

export interface MarineLevel extends RecordMeta {
  lat: number;
  lon: number;
  levelMsl: number;
}

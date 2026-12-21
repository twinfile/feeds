import type { Point, RecordMeta } from './record.js';

export interface Quake extends RecordMeta {
  mag: number;
  place: string;
  depthKm: number;
  lat: number;
  lon: number;
  felt?: number;
  url?: string;
  kind: string;
}

export interface Fire extends RecordMeta {
  lat: number;
  lon: number;
  satellite?: string;
  frpMw?: number;
  confidence?: string;
  dayNight?: 'day' | 'night';
}

export interface SpaceFlare {
  class: string;
  t: number;
  start?: number;
  end?: number;
}

export interface SpaceScales {
  R: number;
  S: number;
  G: number;
}

export interface SpaceWeather extends RecordMeta {
  at: Point;
  kp?: number;
  kpPeakNext36h?: number;
  kpPeakAt?: number;
  kpSeries?: number[];
  probabilityOverhead?: number;
  probabilityNorth?: number;
  solarWindKmS?: number;
  bzNt?: number;
  xrayClass?: string;
  lastFlare?: SpaceFlare;
  scales?: SpaceScales;
  observationTime?: number;
}

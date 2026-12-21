import type { RecordMeta } from './record.js';

export interface Vessel extends RecordMeta {
  mmsi: string;
  lat: number;
  lon: number;
  sog?: number;
  cog?: number;
  heading?: number;
  nav?: number;
  name?: string;
  type?: number;
  length?: number;
  beam?: number;
  dest?: string;
  callsign?: string;
  imo?: number;
  draught?: number;
}

export interface AisStreamUpdate {
  mmsi: string;
  kind: 'position' | 'static';
  t: number;
  lat?: number;
  lon?: number;
  sog?: number;
  cog?: number;
  heading?: number;
  nav?: number;
  name?: string;
  type?: number;
  length?: number;
  beam?: number;
  dest?: string;
  callsign?: string;
  imo?: number;
  draught?: number;
}

export interface BuoyObservation extends RecordMeta {
  station: string;
  name?: string;
  lat: number;
  lon: number;
  waveM?: number;
  periodS?: number;
  dirDeg?: number;
  waterTempC?: number;
  windMps?: number;
  windDir?: number;
  gustMps?: number;
  airTempC?: number;
  pressureHpa?: number;
  visibilityNmi?: number;
}

export interface PlatformReading {
  name: string;
  value: number;
  unit: string;
  depth?: number;
}

export interface PlatformObservation extends RecordMeta {
  station: string;
  name: string;
  lat: number;
  lon: number;
  attribution?: string;
  readings: PlatformReading[];
}

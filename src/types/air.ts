import type { Point, RecordMeta } from './record.js';

export interface AirQuality extends RecordMeta {
  at: Point;
  aqi?: number;
  pm25?: number;
  pm10?: number;
  ozone?: number;
  no2?: number;
  dust?: number;
  aod?: number;
  uv?: number;
  uvClearSky?: number;
  uvMaxToday?: number;
}

export interface AirNowArea {
  name: string;
  state: string;
  pollutant: string;
  aqi: number;
  category: string;
  t: number;
}

export interface AirNowSite {
  id: string;
  name: string;
  lat: number;
  lon: number;
}

export interface AirNowHour {
  id: string;
  name: string;
  param: string;
  unit: string;
  value: number;
  t: number;
  agency: string;
}

export interface AirMonitor extends RecordMeta {
  name: string;
  lat: number;
  lon: number;
  agency?: string;
  readings: { param: string; value: number; unit: string }[];
}

export interface RadiationReading extends RecordMeta {
  lat: number;
  lon: number;
  value: number;
  unit: string;
  deviceId?: string;
}

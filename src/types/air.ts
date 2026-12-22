import type { Point, RecordMeta } from './record.js';

export interface AirHour {
  t: number;
  aqi?: number;
  pm25?: number;
  uv?: number;
}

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
  hourly?: AirHour[];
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

export interface SafecastAirReading extends RecordMeta {
  lat: number;
  lon: number;
  value: number;
  unit: string;
  capturedAt: string;
  parameter: string;
  deviceId?: string;
}

export interface Aircraft extends RecordMeta {
  hex: string;
  flight?: string;
  registration?: string;
  type?: string;
  description?: string;
  operator?: string;
  dbFlags?: number;
  category?: string;
  altBaro?: number | 'ground';
  altGeom?: number;
  gs?: number;
  track?: number;
  trueHeading?: number;
  baroRate?: number;
  geomRate?: number;
  squawk?: string;
  lat?: number;
  lon?: number;
  seenPos?: number;
  navQnh?: number;
}

export interface AircraftSnapshot {
  t: number;
  via: 'adsb.fi' | 'adsb.lol';
  aircraft: Aircraft[];
}

export interface AirportSite {
  icao: string;
  iata: string;
  city: string;
  lat: number;
  lon: number;
}

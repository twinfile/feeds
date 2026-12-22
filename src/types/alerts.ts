import type { RecordMeta } from './record.js';

export type AlertSeverity = 0 | 1 | 2 | 3;

export interface WeatherAlert extends RecordMeta {
  event: string;
  headline?: string;
  description?: string;
  area: string;
  start?: number;
  end?: number;
  expires?: number;
  severity: AlertSeverity;
  urgency?: string;
  certainty?: string;
  office?: string;
  lat?: number;
  lon?: number;
  polygon?: [number, number][];
  url?: string;
  geocodes?: string[];
}

export interface StormReport extends RecordMeta {
  office: string;
  code: string;
  kind: string;
  city?: string;
  lat: number;
  lon: number;
  magnitude?: number;
  unit?: string;
  remark?: string;
  reporter?: string;
}

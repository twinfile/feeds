import type { RecordMeta } from './record.js';

export interface ClimateDay {
  date: string;
  minC?: number;
  maxC?: number;
  precipMm?: number;
  snowMm?: number;
  snowDepthMm?: number;
  trace?: boolean;
}

export interface ClimateNormals extends RecordMeta {
  date: string;
  station: string;
  highC?: number;
  lowC?: number;
  precipMm?: number;
  snowMm?: number;
  recordHighC?: number;
  recordHighYear?: number;
  recordLowC?: number;
  recordLowYear?: number;
  recordSnowMm?: number;
  recordSnowYear?: number;
}

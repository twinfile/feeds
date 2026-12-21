import type { RecordMeta } from './record.js';

export interface WildlifeObservation extends RecordMeta {
  name: string;
  species?: string;
  group?: string;
  lat: number;
  lon: number;
  obscured?: boolean;
  quality?: string;
  threatened?: boolean;
  image?: string;
  url?: string;
  count?: number;
  place?: string;
  notable?: boolean;
}

export interface OrbitalElements extends RecordMeta {
  norad: number;
  name: string;
  epoch: number;
  meanMotion: number;
  eccentricity: number;
  inclinationDeg: number;
  raanDeg: number;
  argPerigeeDeg: number;
  meanAnomalyDeg: number;
  bstar: number;
  raw: Record<string, unknown>;
}

export interface CloseApproach extends RecordMeta {
  designation: string;
  distAu: number;
  absMag?: number;
  relSpeedKms?: number;
  uncertainty?: string;
}

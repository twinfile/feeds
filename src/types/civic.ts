import type { RecordMeta } from './record.js';

export interface GisFeature extends RecordMeta {
  lat: number;
  lon: number;
  attributes: Record<string, unknown>;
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

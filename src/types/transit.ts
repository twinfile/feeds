import type { RecordMeta } from './record.js';

export interface BikeStation extends RecordMeta {
  name: string;
  lat: number;
  lon: number;
  bikes: number;
  ebikes: number;
  docks?: number;
  capacity?: number;
  renting: boolean;
  returning: boolean;
}

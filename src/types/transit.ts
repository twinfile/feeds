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

export interface TransitVehicle extends RecordMeta {
  vehicleId: string;
  label?: string;
  trip?: string;
  route?: string;
  lat: number;
  lon: number;
  bearing?: number;
  speed?: number;
  status?: number;
  stop?: string;
  occupancy?: number;
}

export interface TransitStopTime {
  stop: string;
  t?: number;
  delay?: number;
}

export interface TransitTripUpdate extends RecordMeta {
  trip?: string;
  route?: string;
  dir?: number;
  vehicle?: string;
  stops: TransitStopTime[];
}

export interface GtfsRoute {
  name: string;
  color?: string;
  short?: string;
  type?: number;
}

export interface GtfsStop {
  id: string;
  name: string;
  lat: number;
  lon: number;
  locationType?: string;
}

export interface MobilityHub extends RecordMeta {
  name: string;
  lat: number;
  lon: number;
  city?: string;
  country?: string;
  description?: string;
  networks?: string[];
}

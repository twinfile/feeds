/** How a reading is known. Never mix observed and estimated on one record. */
export type Basis = 'observed' | 'estimated' | 'scheduled' | 'historical';

export interface Point {
  lat: number;
  lon: number;
}

export interface Bounds {
  south: number;
  west: number;
  north: number;
  east: number;
}

export type Place = Point | Bounds;

export interface Citation {
  provider: string;
  license: string;
  attribution: string;
  url: string;
}

export interface RecordMeta {
  id: string;
  t: number;
  basis: Basis;
  citation: Citation;
}

export interface FeedIo {
  fetch?: (input: string, init?: RequestInit) => Promise<Response>;
  now?: () => number;
  userAgent?: string;
  timeoutMs?: number;
  headers?: Record<string, string>;
  maxBytes?: number;
}

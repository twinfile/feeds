import type { Basis } from './record.js';

export type FeedDomain = 'weather' | 'air' | 'water' | 'alerts' | 'hazards' | 'space' | 'radiation' | 'calendar' | 'transit';
export type FeedTime = 'past' | 'present' | 'future';
export type FeedPlace = 'point' | 'bounds' | 'station' | 'zones' | 'areas' | 'country' | 'world';
export type FeedKind = 'capability' | 'primitive';
export type FeedTag = FeedDomain | FeedTime | FeedPlace;

export interface TagTaxonomy {
  domain: FeedDomain[];
  time: FeedTime[];
  basis: Basis[];
  place: FeedPlace[];
  kind: FeedKind[];
}

export interface Capability {
  id: string;
  kind: FeedKind;
  fn: string;
  name: string;
  tags: FeedTag[];
  basis: Basis[];
  providers: string[];
  returns: string;
  query: string[];
}

export interface CapabilityQuery {
  tags?: FeedTag[];
  kind?: FeedKind;
}

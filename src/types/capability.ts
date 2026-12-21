import type { Basis } from './record.js';

type TagsRaw = typeof import('../catalog-data.js').TAGS_RAW;

export type FeedDomain = TagsRaw['domain'][number];
export type FeedTime = TagsRaw['time'][number];
export type FeedPlace = TagsRaw['place'][number];
export type FeedKind = TagsRaw['kind'][number];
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

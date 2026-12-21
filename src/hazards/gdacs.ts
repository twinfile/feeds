import { SOURCES, withQuery } from '../catalog.js';
import { getJson } from '../http.js';
import type { FeedIo } from '../types/record.js';

export interface GdacsSearchQuery extends FeedIo {
  fromDate: string;
  toDate: string;
  eventTypes?: string[];
  pageSize?: number;
  pageNumber?: number;
}

export function gdacsSearchUrl(query: GdacsSearchQuery): string {
  return withQuery(SOURCES.gdacs.search, {
    eventtypes: (query.eventTypes ?? ['EQ', 'TC', 'FL', 'VO', 'DR', 'WF']).join(','),
    fromDate: query.fromDate,
    toDate: query.toDate,
    pagesize: query.pageSize ?? 100,
    pagenumber: query.pageNumber ?? 1,
  });
}

/** Raw GDACS event-list page for ingest pipelines that keep provider features. */
export async function fetchGdacsEvents(query: GdacsSearchQuery): Promise<unknown> {
  return getJson(gdacsSearchUrl(query), query);
}

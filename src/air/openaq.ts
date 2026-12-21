import { SOURCES, withQuery } from '../catalog.js';
import { getJson } from '../http.js';
import type { FeedIo } from '../types/record.js';

export interface OpenAqLatestQuery extends FeedIo {
  parameter?: string;
  limit?: number;
}

/** Raw OpenAQ latest measurements for ingest pipelines that keep provider rows. */
export async function fetchOpenAqLatest(query: OpenAqLatestQuery = {}): Promise<unknown> {
  const url = withQuery(SOURCES.openaq.latest, {
    limit: query.limit ?? 1000,
    parameter: query.parameter,
    order_by: 'lastUpdated',
    sort: 'desc',
  });
  return getJson(url, query);
}

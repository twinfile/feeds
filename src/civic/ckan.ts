import { SOURCES, withQuery } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson } from '../http.js';
import type { FeedIo } from '../types/record.js';

export interface CkanDatastoreQuery extends FeedIo {
  resource: string;
  url?: string;
  filters?: Record<string, string>;
  sort?: string;
  limit?: number;
}

export interface CkanSqlQuery extends FeedIo {
  sql: string;
  url?: string;
}

/** CKAN datastore_search rows. Defaults to the California open-data portal. */
export async function ckanDatastoreSearch(query: CkanDatastoreQuery): Promise<Record<string, unknown>[]> {
  const url = withQuery(query.url ?? SOURCES.caBeaches.search, {
    resource_id: query.resource,
    limit: query.limit ?? 100,
    sort: query.sort,
    filters: query.filters ? JSON.stringify(query.filters) : undefined,
  });
  const raw = await getJson(url, { ...query, timeoutMs: query.timeoutMs ?? 40_000 }) as { success?: boolean; result?: { records?: Record<string, unknown>[] } };
  if (raw.success === false || !Array.isArray(raw.result?.records)) throw new FeedError('CKAN datastore_search missing records', 'ckan');
  return raw.result.records;
}

/** CKAN datastore_search_sql rows. Defaults to Analyze Boston. */
export async function ckanDatastoreSql(query: CkanSqlQuery): Promise<Record<string, unknown>[]> {
  const url = withQuery(query.url ?? SOURCES.bostonOpen.sql, { sql: query.sql });
  const raw = await getJson(url, { ...query, timeoutMs: query.timeoutMs ?? 45_000 }) as { success?: boolean; result?: { records?: Record<string, unknown>[] } };
  if (raw.success === false || !Array.isArray(raw.result?.records)) throw new FeedError('CKAN datastore_search_sql missing records', 'ckan');
  return raw.result.records;
}

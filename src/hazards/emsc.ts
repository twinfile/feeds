import { SOURCES } from '../catalog.js';
import { getJson } from '../http.js';
import type { FeedIo } from '../types/record.js';

export interface EmscFdsnQuery extends FeedIo {
  start: string;
  end?: string;
  minMagnitude?: number;
  limit?: number;
  offset?: number;
}

export function emscFdsnUrl(query: EmscFdsnQuery): string {
  const params = new URLSearchParams({
    format: 'json',
    starttime: query.start,
    orderby: 'time',
    limit: String(query.limit ?? 20_000),
    offset: String(query.offset ?? 1),
  });
  if (query.end) params.set('endtime', query.end);
  if (query.minMagnitude !== undefined) params.set('minmag', String(query.minMagnitude));
  return `${SOURCES.emsc.fdsn}?${params.toString()}`;
}

/** Raw EMSC FDSN GeoJSON for ingest pipelines that keep provider features. */
export async function fetchEmscFdsn(query: EmscFdsnQuery): Promise<unknown> {
  return getJson(emscFdsnUrl(query), query);
}

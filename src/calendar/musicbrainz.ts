import { fill, SOURCES, withQuery } from '../catalog.js';
import { getJson, withRetry } from '../http.js';
import type { FeedIo } from '../types/record.js';

export interface MusicBrainzSearchQuery extends FeedIo {
  year: number;
  country: string;
  limit?: number;
  offset?: number;
}

export function musicBrainzUrl(pathname: string): string {
  return fill(SOURCES.musicbrainz.ws, { path: pathname.replace(/^\/+/, '') }, false);
}

export function musicBrainzEventSearchUrl(query: MusicBrainzSearchQuery): string {
  const country = query.country.toUpperCase();
  const lucene = `date:[${query.year}-01-01 TO ${query.year}-12-31] AND country:${country} AND (type:festival OR type:concert)`;
  return withQuery(musicBrainzUrl('event'), {
    query: lucene,
    limit: query.limit ?? 100,
    offset: query.offset ?? 0,
    fmt: 'json',
  });
}

async function fetchMusicBrainz(url: string, io: FeedIo): Promise<unknown> {
  return withRetry(
    () => getJson(url, io, { accept: 'application/json' }),
    {
      attempts: 4,
      retryable: (status) => status === 429 || status === 503,
      delayMs: (attempt) => 1_500 * attempt,
    },
  );
}

/** Raw MusicBrainz JSON for a WS/2 path such as `event?query=…`. */
export async function fetchMusicBrainzJson(pathname: string, io: FeedIo = {}): Promise<unknown> {
  return fetchMusicBrainz(musicBrainzUrl(pathname), io);
}

/** One MusicBrainz event-search page for concerts and festivals. */
export async function fetchMusicBrainzEvents(query: MusicBrainzSearchQuery): Promise<unknown> {
  return fetchMusicBrainz(musicBrainzEventSearchUrl(query), query);
}

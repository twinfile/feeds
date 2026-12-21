import { fill, SOURCES } from '../catalog.js';
import { getJson, withRetry } from '../http.js';
import type { FeedIo } from '../types/record.js';

export interface SportsDbQuery extends FeedIo {
  apiKey?: string;
}

export function sportsDbApiKey(apiKey?: string): string {
  return apiKey?.trim() || '123';
}

export function sportsDbUrl(pathname: string, apiKey?: string): string {
  return fill(SOURCES.thesportsdb.api, { apiKey: sportsDbApiKey(apiKey), path: pathname.replace(/^\/+/, '') }, false);
}

/** Raw TheSportsDB JSON with retries on 429 and 5xx. */
export async function fetchTheSportsDbJson(pathname: string, query: SportsDbQuery = {}): Promise<unknown> {
  const url = sportsDbUrl(pathname, query.apiKey);
  return withRetry(
    () => getJson(url, query),
    {
      attempts: 5,
      retryable: (status) => status === 429 || (status !== undefined && status >= 500),
      delayMs: (attempt) => 5_000 * attempt,
    },
  );
}

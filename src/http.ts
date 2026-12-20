import { FeedError } from './error.js';
import type { FeedIo } from './types/record.js';

export const DEFAULT_UA = '@twinfile/feeds (https://github.com/twinfile/feeds)';

export function nowOf(io: FeedIo = {}): number {
  return io.now?.() ?? Date.now();
}

export async function getText(url: string, io: FeedIo = {}, headers: Record<string, string> = {}): Promise<string> {
  const fetchFn = io.fetch ?? fetch;
  const timeoutMs = io.timeoutMs ?? 20_000;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetchFn(url, {
      signal: ctrl.signal,
      headers: { 'user-agent': io.userAgent ?? DEFAULT_UA, ...io.headers, ...headers },
    });
    if (!res.ok) throw new FeedError(`HTTP ${res.status} for ${url}`, 'http');
    return await res.text();
  } catch (err) {
    if (err instanceof FeedError) throw err;
    throw new FeedError(`fetch failed for ${url}`, 'http', { cause: err });
  } finally {
    clearTimeout(timer);
  }
}

export async function getJson(url: string, io: FeedIo = {}, headers: Record<string, string> = {}): Promise<unknown> {
  const text = await getText(url, io, headers);
  try {
    return JSON.parse(text) as unknown;
  } catch (err) {
    throw new FeedError(`invalid JSON from ${url}`, 'http', { cause: err });
  }
}

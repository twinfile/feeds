import { FeedError } from './error.js';
import type { FeedIo } from './types/record.js';

export function httpStatus(err: unknown): number | undefined {
  if (!(err instanceof FeedError)) return undefined;
  const match = /^HTTP (\d+) /.exec(err.message);
  return match ? Number(match[1]) : undefined;
}

export async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export async function withRetry<T>(
  run: () => Promise<T>,
  options: {
    attempts: number;
    retryable: (status: number | undefined) => boolean;
    delayMs: (attempt: number) => number;
  },
): Promise<T> {
  let last: unknown;
  for (let attempt = 1; attempt <= options.attempts; attempt += 1) {
    try {
      return await run();
    } catch (err) {
      last = err;
      if (!options.retryable(httpStatus(err)) || attempt === options.attempts) throw err;
      await sleep(options.delayMs(attempt));
    }
  }
  throw last;
}

export const DEFAULT_UA = '@twinfile/feeds (https://github.com/twinfile/feeds)';

export function nowOf(io: FeedIo = {}): number {
  return io.now?.() ?? Date.now();
}

/** True in a document context. Node and snapshot builds stay false. */
export function isBrowserRuntime(): boolean {
  return typeof (globalThis as { document?: unknown }).document !== 'undefined';
}

function requestHeaders(io: FeedIo, headers: Record<string, string>): Record<string, string> {
  const base: Record<string, string> = isBrowserRuntime()
    ? {}
    : { 'user-agent': io.userAgent ?? DEFAULT_UA };
  return { ...base, ...io.headers, ...headers };
}

async function getBytesRaw(url: string, io: FeedIo = {}, headers: Record<string, string> = {}): Promise<Uint8Array> {
  const fetchFn = io.fetch ?? fetch;
  const timeoutMs = io.timeoutMs ?? 20_000;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetchFn(url, {
      signal: ctrl.signal,
      headers: requestHeaders(io, headers),
    });
    if (!res.ok) throw new FeedError(`HTTP ${res.status} for ${url}`, 'http');
    const body = new Uint8Array(await res.arrayBuffer());
    const max = io.maxBytes ?? 30_000_000;
    if (body.byteLength > max) throw new FeedError(`response over ${max} bytes for ${url}`, 'http');
    return body;
  } catch (err) {
    if (err instanceof FeedError) throw err;
    throw new FeedError(`fetch failed for ${url}`, 'http', { cause: err });
  } finally {
    clearTimeout(timer);
  }
}

export async function getBytes(url: string, io: FeedIo = {}, headers: Record<string, string> = {}): Promise<Uint8Array> {
  return getBytesRaw(url, io, headers);
}

export async function getText(url: string, io: FeedIo = {}, headers: Record<string, string> = {}): Promise<string> {
  return new TextDecoder().decode(await getBytesRaw(url, io, headers));
}

export async function getJson(url: string, io: FeedIo = {}, headers: Record<string, string> = {}): Promise<unknown> {
  const text = await getText(url, io, headers);
  try {
    return JSON.parse(text) as unknown;
  } catch (err) {
    throw new FeedError(`invalid JSON from ${url}`, 'http', { cause: err });
  }
}

/** HTTP JSON through the library client. Callers supply the URL; this package does not know the city. */
export async function fetchJson(url: string, io: FeedIo = {}, headers: Record<string, string> = {}): Promise<unknown> {
  return getJson(url, io, headers);
}

export async function fetchText(url: string, io: FeedIo = {}, headers: Record<string, string> = {}): Promise<string> {
  return getText(url, io, headers);
}

export async function fetchBytes(url: string, io: FeedIo = {}, headers: Record<string, string> = {}): Promise<Uint8Array> {
  return getBytes(url, io, headers);
}

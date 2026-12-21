import { SOURCES } from '../catalog.js';
import { getText } from '../http.js';
import type { FeedIo } from '../types/record.js';

export function fccTvQueryUrl(): string {
  return String(SOURCES.fcc.tvQuery);
}

export function fccFmQueryUrl(): string {
  return String(SOURCES.fcc.fmQuery);
}

/** Nationwide FCC DTV query export text. */
export async function fetchFccTvQuery(io: FeedIo = {}): Promise<string> {
  return getText(fccTvQueryUrl(), { ...io, timeoutMs: io.timeoutMs ?? 60_000, maxBytes: io.maxBytes ?? 40_000_000 });
}

/** Nationwide FCC FM query export text. */
export async function fetchFccFmQuery(io: FeedIo = {}): Promise<string> {
  return getText(fccFmQueryUrl(), { ...io, timeoutMs: io.timeoutMs ?? 60_000, maxBytes: io.maxBytes ?? 40_000_000 });
}

import { SOURCES } from '../catalog.js';
import { getText } from '../http.js';
import type { FeedIo } from '../types/record.js';

export function mobilityDatabaseFeedsCsvUrl(): string {
  return SOURCES.mobilityDatabase.feedsCsv;
}

/** Mobility Database feeds CSV used to build GTFS ingest manifests. */
export async function fetchMobilityDatabaseCsv(io: FeedIo = {}): Promise<string> {
  return getText(mobilityDatabaseFeedsCsvUrl(), {
    ...io,
    timeoutMs: io.timeoutMs ?? 60_000,
    maxBytes: io.maxBytes ?? 80_000_000,
  });
}

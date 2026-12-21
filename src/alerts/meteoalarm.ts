import { fill, SOURCES } from '../catalog.js';
import { getJson } from '../http.js';
import type { FeedIo } from '../types/record.js';

/** Raw MeteoAlarm country warning feed for ingest pipelines. */
export async function fetchMeteoAlarmWarnings(country: string, io: FeedIo = {}): Promise<unknown> {
  const url = fill(SOURCES.meteoalarm.warnings, { country }, false);
  return getJson(url, io, { accept: 'application/json' });
}

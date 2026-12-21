import { SOURCES } from '../catalog.js';
import { fetchSourceCoopBytes, sourceCoopObjectUrl } from '../civic/source-coop.js';
import type { FeedIo } from '../types/record.js';
import { unzipCsvText } from '../zip.js';

export function stormEventsCsvZipKey(year: number): string {
  return `storm-events-db/csv/storm_events_all_${year}.csv.zip`;
}

export function stormEventsCsvZipUrl(year: number): string {
  return sourceCoopObjectUrl(String(SOURCES.nceiStormEvents.account), stormEventsCsvZipKey(year));
}

/** NOAA storm-events CSV text for one year, unzipped from the Source Cooperative mirror. */
export async function fetchStormEventsCsv(year: number, io: FeedIo = {}): Promise<string> {
  const zip = await fetchSourceCoopBytes(String(SOURCES.nceiStormEvents.account), stormEventsCsvZipKey(year), io);
  return unzipCsvText(zip);
}

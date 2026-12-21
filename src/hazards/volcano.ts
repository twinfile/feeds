import { SOURCES } from '../catalog.js';
import { getJson } from '../http.js';
import type { FeedIo } from '../types/record.js';

/** Raw USGS volcano notification payload for ingest pipelines. */
export async function fetchUsgsVolcanoNotifications(io: FeedIo = {}): Promise<unknown> {
  return getJson(SOURCES.usgs.volcanoNotifications, io);
}

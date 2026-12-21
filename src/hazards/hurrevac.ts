import { SOURCES } from '../catalog.js';
import { fetchSourceCoopJson, listSourceCoopKeys, sourceCoopObjectUrl } from '../civic/source-coop.js';
import type { FeedIo } from '../types/record.js';

export const HURREVAC_STORM_LIST_PREFIX = 'hurrevac-storm-advisories/storm/';

export function hurrevacStormJsonUrl(stormId: string): string {
  return sourceCoopObjectUrl(String(SOURCES.hurrevac.account), `hurrevac-storm-advisories/storm/${stormId}.json`);
}

export async function listHurrevacStormKeys(io: FeedIo = {}): Promise<string[]> {
  return listSourceCoopKeys({
    account: String(SOURCES.hurrevac.account),
    prefix: HURREVAC_STORM_LIST_PREFIX,
    ...io,
  });
}

/** Raw HURREVAC advisory JSON for one storm. */
export async function fetchHurrevacStormAdvisories(stormId: string, io: FeedIo = {}): Promise<unknown> {
  return fetchSourceCoopJson(String(SOURCES.hurrevac.account), `hurrevac-storm-advisories/storm/${stormId}.json`, io);
}

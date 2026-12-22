import { CITATIONS, SOURCES, fill } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson } from '../http.js';
import { compact } from '../parse.js';
import type { FeedIo } from '../types/record.js';
import type { FloodReading } from '../types/water.js';

export interface EaFloodQuery extends FeedIo {
  measure: string;
  station?: string;
}

/** Latest Environment Agency flood-monitoring reading for one measure. */
export async function eaFloodLatest(query: EaFloodQuery): Promise<FloodReading> {
  const raw = await getJson(fill(SOURCES.eaFlood.latest, { measure: query.measure }, false), { ...query, timeoutMs: query.timeoutMs ?? 40_000 }) as {
    items?: { dateTime?: string; value?: number }[];
  };
  const row = raw.items?.[0], value = row?.value, t = Date.parse(row?.dateTime ?? '');
  if (value == null || !Number.isFinite(value) || !Number.isFinite(t)) throw new FeedError('Environment Agency reading missing', 'ea-flood');
  return compact({
    id: `ea-flood:${query.measure}`,
    t,
    basis: 'observed',
    citation: CITATIONS.eaFlood,
    measure: query.measure,
    station: query.station,
    value,
    unit: 'mAOD',
  });
}

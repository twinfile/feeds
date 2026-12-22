import { CITATIONS, SOURCES, withQuery } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson } from '../http.js';
import type { FeedIo, Point } from '../types/record.js';
import type { MarineLevel } from '../types/water.js';

export interface MarineLevelQuery extends FeedIo {
  at: Point;
  tz: string;
}

/** Open-Meteo marine sea-level height at a point. Model output, not a harbour gauge. */
export async function marineSeaLevel(query: MarineLevelQuery): Promise<MarineLevel> {
  const raw = await getJson(withQuery(SOURCES['open-meteo'].marine, {
    latitude: query.at.lat,
    longitude: query.at.lon,
    current: 'sea_level_height_msl',
    timezone: query.tz,
  }), query) as { current?: { time?: string; sea_level_height_msl?: number } };
  const level = raw.current?.sea_level_height_msl, t = Date.parse(raw.current?.time ?? '');
  if (level == null || !Number.isFinite(level) || !Number.isFinite(t)) throw new FeedError('Open-Meteo marine sea level missing', 'open-meteo');
  return {
    id: `marine:${query.at.lat},${query.at.lon}`,
    t,
    basis: 'estimated',
    citation: CITATIONS.openMeteo,
    lat: query.at.lat,
    lon: query.at.lon,
    levelMsl: level,
  };
}

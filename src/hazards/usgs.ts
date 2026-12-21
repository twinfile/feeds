import { z } from 'zod';
import { CITATIONS, fill, SOURCES } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson, nowOf } from '../http.js';
import { compact, distKm, num, ts } from '../parse.js';
import type { FeedIo, Point } from '../types/record.js';
import type { Quake } from '../types/hazards.js';

const featureSchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  properties: z.object({
    mag: z.number().nullable().optional(),
    place: z.string().nullable().optional(),
    time: z.number().optional(),
    type: z.string().optional(),
    felt: z.number().nullable().optional(),
    url: z.string().optional(),
  }).passthrough(),
  geometry: z.object({
    coordinates: z.array(z.number()),
  }).passthrough(),
}).passthrough();

const collectionSchema = z.object({
  features: z.array(featureSchema).optional(),
}).passthrough();

export interface EarthquakesQuery extends FeedIo {
  at: Point;
  radiusKm?: number;
  days?: number;
  includeSignificant?: boolean;
}

export function parseQuakes(raw: unknown, now = Date.now()): Quake[] {
  const parsed = collectionSchema.safeParse(raw);
  if (!parsed.success) throw new FeedError('USGS payload is not a feature collection', 'usgs');
  const out: Quake[] = [];
  for (const feature of parsed.data.features ?? []) {
    const p = feature.properties;
    const [lon, lat, depth] = feature.geometry.coordinates;
    const t = ts(p.time);
    const kind = p.type ?? 'earthquake';
    if (!t || lon === undefined || lat === undefined || feature.id == null) continue;
    if (kind !== 'earthquake' && !/quarry|explosion/.test(kind)) continue;
    out.push(compact({
      id: `usgs:${feature.id}`,
      t,
      basis: now - t < 2 * 864e5 ? 'observed' : 'historical',
      citation: CITATIONS.usgs,
      mag: num(p.mag ?? undefined) ?? 0,
      place: p.place ?? '',
      depthKm: depth ?? 0,
      lat,
      lon,
      felt: num(p.felt ?? undefined),
      url: p.url,
      kind,
    }));
  }
  return out;
}

export interface UsgsFdsnQuery extends FeedIo {
  start: string;
  end?: string;
  minMagnitude?: number;
  limit?: number;
  offset?: number;
  at?: Point;
  radiusKm?: number;
}

export function usgsFdsnUrl(query: UsgsFdsnQuery): string {
  const params = new URLSearchParams({
    format: 'geojson',
    starttime: query.start,
    orderby: 'time',
    limit: String(query.limit ?? 20_000),
    offset: String(Math.max(1, query.offset ?? 1)),
  });
  if (query.end) params.set('endtime', query.end);
  if (query.minMagnitude !== undefined) params.set('minmagnitude', String(query.minMagnitude));
  if (query.at) {
    params.set('latitude', String(query.at.lat));
    params.set('longitude', String(query.at.lon));
    params.set('maxradiuskm', String(query.radiusKm ?? 400));
  }
  return `${SOURCES.usgs.fdsn}?${params.toString()}`;
}

/** Raw USGS GeoJSON for ingest pipelines that keep provider features. */
export async function fetchUsgsFdsn(query: UsgsFdsnQuery): Promise<unknown> {
  return getJson(usgsFdsnUrl(query), query);
}

export async function fetchUsgsFeed(feedPath: string, io: FeedIo = {}): Promise<unknown> {
  const path = feedPath.replace(/^\//, '');
  return getJson(fill(SOURCES.usgs.feed, { path }, false), io);
}

export async function earthquakes(query: EarthquakesQuery): Promise<Quake[]> {
  const now = nowOf(query);
  const days = query.days ?? 14;
  const radiusKm = query.radiusKm ?? 400;
  const start = new Date(now - days * 864e5).toISOString().slice(0, 10);
  const nearUrl = usgsFdsnUrl({ ...query, start, at: query.at, radiusKm, limit: 100 });
  const jobs: Promise<unknown>[] = [getJson(nearUrl, query)];
  if (query.includeSignificant !== false) jobs.push(fetchUsgsFeed(SOURCES.usgs.significantWeek, query).catch(() => ({ features: [] })));
  const [near, big] = await Promise.all(jobs);
  const byId = new Map<string, Quake>();
  for (const quake of parseQuakes(near, now)) byId.set(quake.id, quake);
  if (big) {
    for (const quake of parseQuakes(big, now)) {
      if (byId.has(quake.id)) continue;
      const km = distKm(quake.lat, quake.lon, query.at.lat, query.at.lon);
      if (quake.mag < 6 && km > 1500) continue;
      byId.set(quake.id, quake);
    }
  }
  return [...byId.values()].sort((a, b) => b.t - a.t);
}

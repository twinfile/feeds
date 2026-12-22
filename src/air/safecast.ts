import { z } from 'zod';
import { CITATIONS, SOURCES, withQuery } from '../catalog.js';
import { getJson, nowOf } from '../http.js';
import { compact, inBounds, ts } from '../parse.js';
import type { Bounds, FeedIo, Point } from '../types/record.js';
import type { RadiationReading } from '../types/air.js';

const rowSchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  device_id: z.union([z.string(), z.number()]).nullable().optional(),
  latitude: z.union([z.string(), z.number()]).optional(),
  longitude: z.union([z.string(), z.number()]).optional(),
  value: z.union([z.string(), z.number()]).optional(),
  unit: z.string().nullable().optional(),
  captured_at: z.string().optional(),
}).passthrough();

export interface RadiationQuery extends FeedIo {
  at: Point;
  distanceM?: number;
  bounds?: Bounds;
  maxAgeMs?: number;
}

export interface SafecastMeasurementsQuery extends FeedIo {
  capturedAfter?: string;
  page?: number;
  limit?: number;
  at?: Point;
  distanceM?: number;
  apiKey?: string;
}

/** Raw Safecast measurement page for ingest pipelines that keep provider rows. */
export async function fetchSafecastMeasurements(query: SafecastMeasurementsQuery = {}): Promise<unknown> {
  const url = withQuery(SOURCES.safecast.measurements, {
    captured_after: query.capturedAfter,
    page: query.page,
    per_page: query.limit,
    latitude: query.at?.lat,
    longitude: query.at?.lon,
    distance: query.distanceM,
  });
  const headers: Record<string, string> = {};
  if (query.apiKey) headers.authorization = `Token token=${query.apiKey}`;
  return getJson(url, { ...query, timeoutMs: query.timeoutMs ?? 30_000 }, headers);
}

export async function radiation(query: RadiationQuery): Promise<RadiationReading[]> {
  const now = nowOf(query);
  const maxAge = query.maxAgeMs ?? 14 * 864e5;
  const after = new Date(now - maxAge).toISOString().slice(0, 10);
  const distance = query.distanceM ?? 50_000;
  const url = withQuery(SOURCES.safecast.measurements, {
    latitude: query.at.lat,
    longitude: query.at.lon,
    distance,
    per_page: 100,
    captured_after: after,
  });
  const raw = await getJson(url, { ...query, timeoutMs: query.timeoutMs ?? 30_000 });
  const rows = z.array(rowSchema).safeParse(raw);
  if (!rows.success) return [];
  const latest = new Map<string, RadiationReading>();
  for (const row of rows.data) {
    const lat = Number(row.latitude), lon = Number(row.longitude), value = Number(row.value), t = ts(row.captured_at);
    if (!t || now - t > maxAge || !Number.isFinite(lat) || !Number.isFinite(lon) || !Number.isFinite(value)) continue;
    if (query.bounds && !inBounds(lat, lon, query.bounds)) continue;
    const key = `${lat.toFixed(3)},${lon.toFixed(3)}`;
    const prev = latest.get(key);
    if (prev && prev.t >= t) continue;
    latest.set(key, compact({
      id: `safecast:${row.device_id ?? row.id ?? key}`,
      t,
      basis: 'observed',
      citation: CITATIONS.safecast,
      lat,
      lon,
      value,
      unit: row.unit ?? 'cpm',
      deviceId: row.device_id == null ? undefined : String(row.device_id),
    }));
  }
  return [...latest.values()];
}

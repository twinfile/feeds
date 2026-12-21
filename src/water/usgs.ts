import { CITATIONS, SOURCES, withQuery } from '../catalog.js';
import { getJson, nowOf } from '../http.js';
import { inBounds, ts } from '../parse.js';
import type { Bounds, FeedIo } from '../types/record.js';
import type { WaterGauge, WaterReading } from '../types/water.js';

const PARAM: Record<string, [string, string, (v: number) => number]> = {
  '00060': ['Flow', 'm³/s', (v) => v * 0.0283168],
  '00065': ['Gauge height', 'm', (v) => v * 0.3048],
  '00062': ['Reservoir elevation', 'm', (v) => v * 0.3048],
  '63160': ['Elevation', 'm NAVD88', (v) => v * 0.3048],
  '00010': ['Water', '°C', (v) => v],
  '00045': ['Rain', 'mm', (v) => v * 25.4],
  '62623': ['Estuary elevation', 'm', (v) => v * 0.3048],
  '00020': ['Air', '°C', (v) => v],
  '00095': ['Conductance', 'µS/cm', (v) => v],
  '00300': ['Dissolved oxygen', 'mg/L', (v) => v],
  '00400': ['pH', '', (v) => v],
  '63680': ['Turbidity', 'FNU', (v) => v],
  '72019': ['Depth to groundwater', 'm', (v) => v * 0.3048],
  '00035': ['Wind', 'm/s', (v) => v * 0.44704],
  '00036': ['Wind from', '°', (v) => v],
};

export interface WaterGaugesQuery extends FeedIo {
  bounds: Bounds;
  apiKey?: string;
  skipWells?: boolean;
  skipIds?: string[];
  maxAgeMs?: number;
}

function bbox(bounds: Bounds): string {
  return `${bounds.west},${bounds.south},${bounds.east},${bounds.north}`;
}

function ioOf(query: WaterGaugesQuery): FeedIo {
  return query.apiKey ? { ...query, headers: { ...query.headers, 'x-api-key': query.apiKey } } : query;
}

export async function waterGauges(query: WaterGaugesQuery): Promise<WaterGauge[]> {
  const io = ioOf(query);
  const latest = await getJson(withQuery(SOURCES.usgsWater.latest, { f: 'json', bbox: bbox(query.bounds), limit: 2000 }), { ...io, timeoutMs: query.timeoutMs ?? 45_000 }) as { features?: { properties?: Record<string, unknown>; geometry?: { coordinates?: number[] } }[] };
  const names = new Map<string, { name?: string; siteType?: string }>();
  for (let offset = 0; offset < 10_000; offset += 5000) {
    const locations = await getJson(withQuery(SOURCES.usgsWater.locations, {
      f: 'json', bbox: bbox(query.bounds), limit: 5000, offset, properties: 'monitoring_location_name,site_type', skipGeometry: 'true',
    }), { ...io, timeoutMs: query.timeoutMs ?? 60_000 }) as { features?: { id?: string; properties?: { monitoring_location_name?: string; site_type?: string } }[] };
    const page = locations.features ?? [];
    for (const feature of page) {
      if (feature.id) names.set(feature.id, { name: feature.properties?.monitoring_location_name, siteType: feature.properties?.site_type });
    }
    if (page.length < 5000) break;
  }
  const skip = new Set(query.skipIds ?? []);
  const now = nowOf(query);
  const maxAge = query.maxAgeMs ?? 12 * 3600e3;
  const by = new Map<string, WaterGauge>();
  for (const feature of latest.features ?? []) {
    const p = feature.properties ?? {};
    const id = String(p.monitoring_location_id ?? '');
    const def = PARAM[String(p.parameter_code ?? '')];
    const t = ts(p.time);
    const value = p.value == null || p.value === '' ? NaN : +String(p.value);
    const coords = feature.geometry?.coordinates;
    if (!id || skip.has(id) || !def || !t || now - t > maxAge || !Number.isFinite(value) || value < -9000 || !coords) continue;
    const lat = coords[1]!, lon = coords[0]!;
    if (!inBounds(lat, lon, query.bounds)) continue;
    const meta = names.get(id);
    if (query.skipWells && /well/i.test(meta?.siteType ?? '')) continue;
    const reading: WaterReading = { param: def[0], value: def[2](value), unit: def[1] };
    const current: WaterGauge = by.get(id) ?? {
      id: `usgs-water:${id}`,
      t: 0,
      basis: 'observed' as const,
      citation: CITATIONS.usgsWater,
      name: meta?.name,
      siteType: meta?.siteType,
      lat,
      lon,
      readings: [],
    };
    if (!current.readings.some((row) => row.param === reading.param)) current.readings.push(reading);
    current.t = Math.max(current.t, t);
    by.set(id, current);
  }
  return [...by.values()];
}

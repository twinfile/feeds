import { fetchJson } from '../src/index.js';
import type { FeedIo } from '../src/types/record.js';
import type { Position, SnapshotFeature } from './geojson.js';

type ZoneGeometry = SnapshotFeature['geometry'];

interface ZoneFeature {
  geometry?: { type?: string; coordinates?: unknown } | null;
}

function polygonsOf(geometry: ZoneFeature['geometry']): Position[][][] {
  if (!geometry?.type || geometry.coordinates == null) return [];
  if (geometry.type === 'Polygon' && Array.isArray(geometry.coordinates)) {
    return [geometry.coordinates as Position[][]];
  }
  if (geometry.type === 'MultiPolygon' && Array.isArray(geometry.coordinates)) {
    return geometry.coordinates as Position[][][];
  }
  return [];
}

export function geometryFromPolygons(polygons: Position[][][]): ZoneGeometry | undefined {
  if (!polygons.length) return undefined;
  if (polygons.length === 1) return { type: 'Polygon', coordinates: polygons[0]! };
  return { type: 'MultiPolygon', coordinates: polygons };
}

async function loadZone(url: string, io: FeedIo, cache: Map<string, Promise<Position[][][]>>): Promise<Position[][][]> {
  const hit = cache.get(url);
  if (hit) return hit;
  const pending = fetchJson(url, io, { accept: 'application/geo+json' })
    .then((raw) => polygonsOf((raw as ZoneFeature).geometry))
    .catch(() => [] as Position[][][]);
  cache.set(url, pending);
  return pending;
}

export async function prefetchZones(urls: string[], io: FeedIo, cache: Map<string, Promise<Position[][][]>>): Promise<void> {
  const queue = [...new Set(urls)];
  const workers = Array.from({ length: Math.min(6, queue.length) }, async () => {
    while (queue.length) {
      const url = queue.shift();
      if (url) await loadZone(url, io, cache);
    }
  });
  await Promise.all(workers);
}

/** Fill zone alerts that arrive with null geometry from the NWS zone shapes. */
export async function zonesGeometry(urls: string[], io: FeedIo, cache: Map<string, Promise<Position[][][]>>): Promise<ZoneGeometry | undefined> {
  const polygons: Position[][][] = [];
  for (const url of urls) polygons.push(...await loadZone(url, io, cache));
  return geometryFromPolygons(polygons);
}

export function zoneUrlsOf(feature: { properties?: { affectedZones?: unknown } }): string[] {
  const zones = feature.properties?.affectedZones;
  if (!Array.isArray(zones)) return [];
  return zones.filter((url): url is string => typeof url === 'string' && url.startsWith('https://api.weather.gov/zones/'));
}

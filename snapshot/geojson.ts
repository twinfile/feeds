import type { Citation } from '../src/types/record.js';

export type Position = [number, number];

export interface SnapshotFeature {
  type: 'Feature';
  properties: Record<string, string | number | boolean | null>;
  geometry:
    | { type: 'Point'; coordinates: Position }
    | { type: 'Polygon'; coordinates: Position[][] }
    | { type: 'MultiPolygon'; coordinates: Position[][][] };
}

export interface SnapshotCollection {
  type: 'FeatureCollection';
  features: SnapshotFeature[];
}

export function pointGeometry(lon: number, lat: number): SnapshotFeature['geometry'] {
  return { type: 'Point', coordinates: [lon, lat] };
}

/** NWS rings are `[lat, lon]`; GeoJSON wants `[lon, lat]`. */
export function polygonGeometry(ring: [number, number][]): SnapshotFeature['geometry'] {
  return { type: 'Polygon', coordinates: [ring.map(([lat, lon]) => [lon, lat])] };
}

export function citeProps(citation: Citation): Record<string, string> {
  return {
    citation_provider: citation.provider,
    citation_license: citation.license,
    citation_attribution: citation.attribution,
    citation_url: citation.url,
  };
}

export function isoTime(t: number): string {
  return new Date(t).toISOString();
}

export function collectionOf(features: SnapshotFeature[]): SnapshotCollection {
  return { type: 'FeatureCollection', features };
}

export function bboxOf(features: SnapshotFeature[]): [number, number, number, number] {
  if (!features.length) return [-180, -90, 180, 90];
  let west = 180, south = 90, east = -180, north = -90;
  for (const feature of features) {
    for (const [lon, lat] of positionsOf(feature)) {
      west = Math.min(west, lon);
      south = Math.min(south, lat);
      east = Math.max(east, lon);
      north = Math.max(north, lat);
    }
  }
  return [west, south, east, north];
}

export function timeRangeOf(features: SnapshotFeature[]): [string, string] | undefined {
  const times = features
    .map((feature) => feature.properties.t)
    .filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
  if (!times.length) return undefined;
  return [isoTime(Math.min(...times)), isoTime(Math.max(...times))];
}

function positionsOf(feature: SnapshotFeature): Position[] {
  switch (feature.geometry.type) {
    case 'Point':
      return [feature.geometry.coordinates];
    case 'Polygon':
      return feature.geometry.coordinates.flat();
    case 'MultiPolygon':
      return feature.geometry.coordinates.flat(2);
    default: {
      const exhaustive: never = feature.geometry;
      return exhaustive;
    }
  }
}

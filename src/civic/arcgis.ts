import { CITATIONS, sourceRow, withQuery } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson, nowOf } from '../http.js';
import { compact, inBounds } from '../parse.js';
import type { Bounds, Citation, FeedIo } from '../types/record.js';
import type { GisFeature } from '../types/civic.js';

export interface ArcgisQuery extends FeedIo {
  url?: string;
  /** Catalog source id. URLs and query defaults live in `data/sources.yml`. */
  source?: string;
  /** Catalog field for the query URL, such as `planned` or `live`. */
  layer?: string;
  outFields?: string;
  where?: string;
  orderByFields?: string;
  resultRecordCount?: number;
  bounds?: Bounds;
}

function catalogText(row: Record<string, unknown>, field: string): string | undefined {
  const value = row[field];
  return typeof value === 'string' && value ? value : undefined;
}

function catalogNumber(row: Record<string, unknown>, field: string): number | undefined {
  const value = row[field];
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function arcgisTarget(query: ArcgisQuery): { url: string; citation: Citation; outFields?: string; orderByFields?: string; resultRecordCount?: number } {
  if (query.url) {
    return {
      url: query.url,
      citation: CITATIONS.arcgis,
      outFields: query.outFields,
      orderByFields: query.orderByFields,
      resultRecordCount: query.resultRecordCount,
    };
  }
  if (!query.source) throw new FeedError('ArcGIS url or source required', 'arcgis');
  const row = sourceRow(query.source);
  const field = query.layer ?? catalogText(row, 'urlField');
  if (!field) throw new FeedError(`ArcGIS source ${query.source} needs a urlField or layer`, 'arcgis');
  const url = catalogText(row, field);
  if (!url) throw new FeedError(`source ${query.source} has no ${field}`, 'arcgis');
  const citation = row.citation && typeof row.citation === 'object' ? row.citation as Citation : CITATIONS.arcgis;
  return {
    url,
    citation,
    outFields: query.outFields ?? catalogText(row, 'outFields'),
    orderByFields: query.orderByFields ?? catalogText(row, 'orderByFields'),
    resultRecordCount: query.resultRecordCount ?? catalogNumber(row, 'resultRecordCount'),
  };
}

function pointOf(geometry: Record<string, unknown> | undefined): { lat: number; lon: number } | undefined {
  if (!geometry) return undefined;
  if (typeof geometry.y === 'number' && typeof geometry.x === 'number') return { lat: geometry.y, lon: geometry.x };
  const rings = geometry.rings as number[][][] | undefined;
  if (rings?.[0]?.[0]) return { lat: rings[0][0][1]!, lon: rings[0][0][0]! };
  const paths = geometry.paths as number[][][] | undefined;
  if (paths?.[0]?.[0]) return { lat: paths[0][0][1]!, lon: paths[0][0][0]! };
  return undefined;
}

export interface ArcgisGeoJsonQuery extends FeedIo {
  url: string;
  where?: string;
  outFields?: string;
  resultRecordCount?: number;
  resultOffset?: number;
}

/** Raw ArcGIS GeoJSON for ingest pipelines that keep provider geometry. */
export async function fetchArcgisGeoJson(query: ArcgisGeoJsonQuery): Promise<unknown> {
  const href = withQuery(query.url, {
    where: query.where ?? '1=1',
    outFields: query.outFields ?? '*',
    returnGeometry: 'true',
    outSR: 4326,
    f: 'geojson',
    resultRecordCount: query.resultRecordCount,
    resultOffset: query.resultOffset,
  });
  return getJson(href, { ...query, timeoutMs: query.timeoutMs ?? 40_000 });
}

export async function arcgisFeatures(query: ArcgisQuery): Promise<GisFeature[]> {
  const target = arcgisTarget(query);
  const href = query.url ? target.url : withQuery(target.url, {
    where: query.where ?? '1=1',
    geometry: query.bounds ? `${query.bounds.west},${query.bounds.south},${query.bounds.east},${query.bounds.north}` : undefined,
    geometryType: query.bounds ? 'esriGeometryEnvelope' : undefined,
    inSR: query.bounds ? 4326 : undefined,
    spatialRel: query.bounds ? 'esriSpatialRelIntersects' : undefined,
    outFields: target.outFields ?? '*',
    returnGeometry: 'true',
    outSR: 4326,
    orderByFields: target.orderByFields,
    resultRecordCount: target.resultRecordCount,
    f: 'json',
  });
  const raw = await getJson(href, { ...query, timeoutMs: query.timeoutMs ?? 40_000 }) as { error?: { message?: string }; features?: unknown[] };
  if (raw.error) throw new FeedError(raw.error.message ?? 'ArcGIS query failed', 'arcgis');
  const now = nowOf(query), out: GisFeature[] = [];
  for (const feature of raw.features ?? []) {
    const f = feature as { attributes?: Record<string, unknown>; geometry?: Record<string, unknown> };
    const point = pointOf(f.geometry);
    if (!point) continue;
    if (query.bounds && !inBounds(point.lat, point.lon, query.bounds)) continue;
    const id = String(f.attributes?.OBJECTID ?? f.attributes?.objectid ?? f.attributes?.ID ?? f.attributes?.id ?? `${point.lat},${point.lon}`);
    out.push(compact({
      id: `arcgis:${id}`,
      t: now,
      basis: 'observed',
      citation: target.citation,
      lat: point.lat,
      lon: point.lon,
      attributes: f.attributes ?? {},
    }));
  }
  return out;
}

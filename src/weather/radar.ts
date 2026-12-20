import { CITATIONS, fill, SOURCES } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson, nowOf } from '../http.js';
import { ts } from '../parse.js';
import type { Bounds, FeedIo } from '../types/record.js';
import type { RadarComposite, RadarFrame } from '../types/radar.js';

export interface RadarQuery extends FeedIo {
  bounds: Bounds;
  width?: number;
  height?: number;
  frames?: number;
}

function stamp(t: number): string {
  return new Date(t).toISOString().replace(/\D/g, '').slice(0, 12);
}

function tilesUrl(t: number): string {
  return fill(SOURCES.iem.radarTiles, { stamp: stamp(t), z: '{z}', x: '{x}', y: '{y}' }, false);
}

function imageUrl(t: number, bounds: Bounds, width: number, height: number): string {
  const params = new URLSearchParams({
    SERVICE: 'WMS',
    VERSION: '1.1.1',
    REQUEST: 'GetMap',
    LAYERS: 'nexrad-n0q-wmst',
    STYLES: '',
    SRS: 'EPSG:4326',
    BBOX: `${bounds.west},${bounds.south},${bounds.east},${bounds.north}`,
    WIDTH: String(width),
    HEIGHT: String(height),
    FORMAT: 'image/png',
    TRANSPARENT: 'TRUE',
    TIME: `${new Date(t).toISOString().slice(0, 19)}Z`,
  });
  return `${SOURCES.iem.radarWms}?${params}`;
}

export async function radarComposite(query: RadarQuery): Promise<RadarComposite> {
  const raw = await getJson(SOURCES.iem.radarMeta, { ...query, timeoutMs: query.timeoutMs ?? 30_000 }) as { meta?: { valid?: string } };
  const t = ts(raw.meta?.valid);
  if (!t) throw new FeedError('IEM radar valid time missing', 'iem');
  const width = query.width ?? 560, height = query.height ?? 400, count = query.frames ?? 13;
  const frames: RadarFrame[] = Array.from({ length: count }, (_, i) => {
    const at = t - (count - 1 - i) * 5 * 60e3;
    return { t: at, url: imageUrl(at, query.bounds, width, height), tiles: tilesUrl(at) };
  });
  return {
    id: `iem:radar:${query.bounds.west},${query.bounds.south}`,
    t,
    basis: 'observed',
    citation: CITATIONS.iem,
    bounds: query.bounds,
    width,
    height,
    url: imageUrl(t, query.bounds, width, height),
    tiles: tilesUrl(t),
    frames,
  };
}

export function radarAgeMs(rec: RadarComposite, io: FeedIo = {}): number {
  return nowOf(io) - rec.t;
}

import { CITATIONS, SOURCES, withQuery } from '../catalog.js';
import { getJson, nowOf } from '../http.js';
import type { Bounds, FeedIo } from '../types/record.js';
import type { AtlasProbeCensus } from '../types/internet.js';

const PROBE_FIELDS = 'id,asn_v4,is_anchor,status_since';

export interface RipeAtlasProbesQuery extends FeedIo {
  bounds: Bounds;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' ? value as Record<string, unknown> : undefined;
}

function probeRows(raw: unknown): Record<string, unknown>[] {
  const results = asRecord(raw)?.results;
  return Array.isArray(results) ? results.map(asRecord).filter((row): row is Record<string, unknown> => Boolean(row)) : [];
}

function probeCount(raw: unknown): number {
  const count = asRecord(raw)?.count;
  return typeof count === 'number' && Number.isFinite(count) ? count : probeRows(raw).length;
}

function atlasUrl(bounds: Bounds, status: 1 | 2): string {
  return withQuery(String(SOURCES.ripeAtlas.probes), {
    latitude__gte: bounds.south,
    latitude__lte: bounds.north,
    longitude__gte: bounds.west,
    longitude__lte: bounds.east,
    page_size: 500,
    fields: PROBE_FIELDS,
    status,
  });
}

/** Summarize RIPE Atlas probe connectivity. Counts only; probe descriptions stay private. */
export function parseAtlasProbeCensus(onlineRaw: unknown, offlineRaw: unknown, now = Date.now()): AtlasProbeCensus {
  const onlineRows = probeRows(onlineRaw);
  const dropped = probeRows(offlineRaw).filter((row) => {
    const since = typeof row.status_since === 'number' ? row.status_since * 1000 : NaN;
    return Number.isFinite(since) && now - since < 3600e3;
  });
  const online = probeCount(onlineRaw);
  const offline = probeCount(offlineRaw);
  const networks = new Set(onlineRows.map((row) => row.asn_v4).filter((asn) => typeof asn === 'number')).size;
  return {
    id: 'ripe-atlas:census',
    t: now,
    basis: 'observed',
    citation: CITATIONS.ripeAtlas,
    online,
    offline,
    droppedLastHour: dropped.length,
    networks,
    anchors: onlineRows.filter((row) => row.is_anchor === true).length,
    dropShare: dropped.length / Math.max(1, online + dropped.length),
  };
}

/** Count connected and recently disconnected RIPE Atlas probes in bounds. */
export async function ripeAtlasProbes(query: RipeAtlasProbesQuery): Promise<AtlasProbeCensus> {
  const io = { ...query, timeoutMs: query.timeoutMs ?? 20_000 };
  const [online, offline] = await Promise.all([
    getJson(atlasUrl(query.bounds, 1), io),
    getJson(atlasUrl(query.bounds, 2), io),
  ]);
  return parseAtlasProbeCensus(online, offline, nowOf(query));
}

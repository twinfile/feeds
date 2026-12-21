import { CITATIONS, SOURCES, fill } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson, nowOf } from '../http.js';
import { compact, inBounds, zonedTime } from '../parse.js';
import type { Bounds, FeedIo } from '../types/record.js';
import type { RoadClosure } from '../types/civic.js';

export interface CaltransQuery extends FeedIo {
  url?: string;
  district?: number;
  tz: string;
  bounds?: Bounds;
}

function caltransUrl(query: CaltransQuery): string {
  if (query.url) return query.url;
  if (query.district == null) throw new FeedError('Caltrans url or district required', 'caltrans');
  return fill(SOURCES.caltrans.lcs, { district: query.district, districtPadded: String(query.district).padStart(2, '0') }, false);
}

function when(date: string | undefined, time: string | undefined, tz: string): number | undefined {
  if (!date) return undefined;
  return zonedTime(date, time ? time.slice(0, 5) : '00:00', tz);
}

export async function caltransClosures(query: CaltransQuery): Promise<RoadClosure[]> {
  const raw = await getJson(caltransUrl(query), { ...query, timeoutMs: query.timeoutMs ?? 40_000, maxBytes: query.maxBytes ?? 20_000_000 }) as { data?: unknown[] };
  const now = nowOf(query), out: RoadClosure[] = [], seen = new Set<string>();
  for (const wrap of raw.data ?? []) {
    const row = wrap as { lcs?: Record<string, unknown> } & Record<string, unknown>;
    const r = (row.lcs ?? row) as Record<string, unknown>;
    const loc = r.location as { begin?: Record<string, unknown>; travelFlowDirection?: string } | undefined;
    const begin = loc?.begin ?? {};
    const closure = (r.closure ?? {}) as Record<string, unknown>;
    const stamp = (closure.closureTimestamp ?? {}) as Record<string, string>;
    const rec = (r.recordTimestamp ?? {}) as Record<string, string>;
    const lat = Number(begin.beginLatitude), lon = Number(begin.beginLongitude);
    const id = String(closure.closureID ?? r.index ?? '');
    if (!id || !Number.isFinite(lat) || !Number.isFinite(lon) || seen.has(id)) continue;
    if (query.bounds && !inBounds(lat, lon, query.bounds)) continue;
    const start = when(stamp.closureStartDate, stamp.closureStartTime, query.tz);
    const end = when(stamp.closureEndDate, stamp.closureEndTime, query.tz);
    if (end && end < now) continue;
    if (start && start > now + 2 * 864e5) continue;
    seen.add(id);
    out.push(compact({
      id: `caltrans:${id}`,
      t: when(rec.recordDate, rec.recordTime, query.tz) ?? now,
      basis: start && start > now ? 'scheduled' : 'observed',
      citation: CITATIONS.caltrans,
      closureId: id,
      lat,
      lon,
      type: closure.typeOfClosure ? String(closure.typeOfClosure) : undefined,
      work: closure.typeOfWork ? String(closure.typeOfWork) : undefined,
      facility: closure.facility ? String(closure.facility) : undefined,
      route: begin.beginRoute ? String(begin.beginRoute) : undefined,
      direction: loc?.travelFlowDirection,
      place: begin.beginLocationName ? String(begin.beginLocationName) : undefined,
      nearby: begin.beginNearbyPlace ? String(begin.beginNearbyPlace) : undefined,
      lanes: closure.lanesClosed ? String(closure.lanesClosed) : undefined,
      start,
      end,
    }));
  }
  return out;
}

import { CITATIONS, SOURCES, withQuery } from '../catalog.js';
import { getJson, nowOf } from '../http.js';
import { compact, inBounds, ts } from '../parse.js';
import type { StormReport } from '../types/alerts.js';
import type { Bounds, FeedIo } from '../types/record.js';

export interface StormReportsQuery extends FeedIo {
  offices: string[];
  bounds?: Bounds;
  padDeg?: number;
  hours?: number;
}

function iso(t: number): string {
  return `${new Date(t).toISOString().slice(0, 16)}Z`;
}

function padded(bounds: Bounds, pad: number): Bounds {
  return { south: bounds.south - pad, west: bounds.west - pad, north: bounds.north + pad, east: bounds.east + pad };
}

export async function stormReports(query: StormReportsQuery): Promise<StormReport[]> {
  const now = nowOf(query);
  const hours = query.hours ?? 24;
  const start = Math.floor(now / 6e5) * 6e5 - hours * 3600e3;
  const end = Math.floor(now / 6e5) * 6e5 + 6e5;
  const url = withQuery(SOURCES.iem.lsr, { wfos: query.offices.join(','), sts: iso(start), ets: iso(end) });
  const raw = await getJson(url, { ...query, timeoutMs: query.timeoutMs ?? 40_000 }) as { features?: { properties?: Record<string, unknown>; geometry?: { coordinates?: number[] } }[] };
  const offices = new Set(query.offices);
  const box = query.bounds ? padded(query.bounds, query.padDeg ?? 0) : undefined;
  const out: StormReport[] = [], seen = new Set<string>();
  for (const feature of raw.features ?? []) {
    const p = feature.properties ?? {};
    const [lon, lat] = feature.geometry?.coordinates ?? [];
    const office = String(p.wfo ?? '');
    if (!offices.has(office) || lat == null || lon == null) continue;
    if (box && !inBounds(lat, lon, box)) continue;
    const t = ts(p.valid);
    if (!t) continue;
    const kind = String(p.typetext ?? '');
    const code = String(p.type ?? '');
    const id = `lsr:${code}-${t}-${lat.toFixed(2)}-${lon.toFixed(2)}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const mag = p.magf ?? p.magnitude;
    out.push(compact({
      id,
      t,
      basis: 'observed',
      citation: CITATIONS.iem,
      office,
      code,
      kind,
      city: p.city ? String(p.city) : undefined,
      lat,
      lon,
      magnitude: mag == null || mag === '' ? undefined : Number(mag),
      unit: p.unit ? String(p.unit) : undefined,
      remark: p.remark ? String(p.remark) : undefined,
      reporter: p.source ? String(p.source) : undefined,
    }));
  }
  return out;
}

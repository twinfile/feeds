import { CITATIONS, SOURCES, fill } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson, nowOf } from '../http.js';
import { compact, num, ts } from '../parse.js';
import type { Aircraft, AircraftSnapshot } from '../types/air.js';
import type { FeedIo } from '../types/record.js';

export interface AircraftQuery extends FeedIo {
  lat: number;
  lon: number;
  nm: number;
  apiKey?: string;
}

function headingDeg(v: unknown): number | undefined {
  const n = num(v);
  return n != null && n >= 0 && n <= 360 ? n : undefined;
}

function mapAircraft(row: Record<string, unknown>, now: number, via: AircraftSnapshot['via']): Aircraft | undefined {
  const hex = String(row.hex ?? '').toLowerCase();
  if (!hex) return undefined;
  const lat = num(row.lat), lon = num(row.lon);
  if (lat == null || lon == null || lat < -90 || lat > 90 || lon < -180 || lon > 180) return undefined;
  const seen = num(row.seen_pos) ?? 0;
  const altBaro: Aircraft['altBaro'] = row.alt_baro === 'ground' ? 'ground' : num(row.alt_baro);
  return compact({
    id: `${via}:${hex}`,
    t: now - seen * 1000,
    basis: 'observed' as const,
    citation: via === 'adsb.fi' ? CITATIONS.adsbFi : CITATIONS.adsbLol,
    hex,
    flight: typeof row.flight === 'string' ? row.flight.trim() || undefined : undefined,
    registration: typeof row.r === 'string' ? row.r : undefined,
    type: typeof row.t === 'string' ? row.t : undefined,
    description: typeof row.desc === 'string' ? row.desc : undefined,
    operator: typeof row.ownOp === 'string' ? row.ownOp : undefined,
    dbFlags: num(row.dbFlags),
    category: typeof row.category === 'string' ? row.category : undefined,
    altBaro,
    altGeom: num(row.alt_geom),
    gs: num(row.gs),
    track: headingDeg(row.track),
    trueHeading: headingDeg(row.true_heading),
    baroRate: num(row.baro_rate),
    geomRate: num(row.geom_rate),
    squawk: typeof row.squawk === 'string' ? row.squawk : undefined,
    lat,
    lon,
    seenPos: seen,
    navQnh: num(row.nav_qnh),
  });
}

async function snapshot(url: string, query: AircraftQuery, via: AircraftSnapshot['via'], headers: Record<string, string> = {}): Promise<AircraftSnapshot> {
  const raw = await getJson(url, query, headers) as { now?: unknown; aircraft?: unknown; ac?: unknown };
  const list = (Array.isArray(raw.aircraft) ? raw.aircraft : Array.isArray(raw.ac) ? raw.ac : undefined) as Record<string, unknown>[] | undefined;
  if (!list) throw new FeedError(`${via} returned no aircraft list`, via);
  const now = ts(raw.now) ?? nowOf(query);
  return { t: now, via, aircraft: list.map((row) => mapAircraft(row, now, via)).filter((row): row is Aircraft => Boolean(row)) };
}

export async function adsbFiAircraft(query: AircraftQuery): Promise<AircraftSnapshot> {
  const url = fill(SOURCES.adsbFi.point, { lat: query.lat, lon: query.lon, nm: query.nm }, false);
  return snapshot(url, { ...query, timeoutMs: query.timeoutMs ?? 8000 }, 'adsb.fi');
}

export async function adsbLolAircraft(query: AircraftQuery): Promise<AircraftSnapshot> {
  const url = fill(SOURCES.adsbLol.point, { lat: query.lat, lon: query.lon, nm: query.nm }, false);
  const headers: Record<string, string> = query.apiKey ? { 'x-api-key': query.apiKey } : {};
  return snapshot(url, { ...query, timeoutMs: query.timeoutMs ?? 25_000 }, 'adsb.lol', headers);
}

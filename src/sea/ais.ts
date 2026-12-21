import { CITATIONS, SOURCES, withQuery } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson, nowOf } from '../http.js';
import { compact, inBounds, num, ts } from '../parse.js';
import type { Bounds, FeedIo } from '../types/record.js';
import type { AisStreamUpdate, Vessel } from '../types/sea.js';

export interface AisQuery extends FeedIo {
  bounds: Bounds;
  token?: string;
  username?: string;
}

function clean(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  const s = v.replace(/@+$/g, '').trim();
  return s || undefined;
}

function dims(d: { A?: unknown; B?: unknown; C?: unknown; D?: unknown } | undefined) {
  if (!d) return {};
  const length = (Number(d.A) || 0) + (Number(d.B) || 0) || undefined;
  const beam = (Number(d.C) || 0) + (Number(d.D) || 0) || undefined;
  return { length, beam };
}

export async function openWatersVessels(query: AisQuery): Promise<Vessel[]> {
  const { south: S, west: W, north: N, east: E } = query.bounds;
  const url = withQuery(SOURCES.openwaters.vessels, { bbox: `${S},${W},${N},${E}`, max_age: '60m', kind: 'vessel' });
  const headers: Record<string, string> = query.token ? { authorization: `Bearer ${query.token}` } : {};
  const raw = await getJson(url, { ...query, timeoutMs: query.timeoutMs ?? 20_000 }, headers) as { type?: string; features?: unknown[] };
  if (raw?.type !== 'FeatureCollection' || !Array.isArray(raw.features)) throw new FeedError('Open Waters unexpected response', 'openwaters');
  const now = nowOf(query), out: Vessel[] = [];
  for (const feature of raw.features) {
    const f = feature as { id?: unknown; properties?: Record<string, unknown>; geometry?: { coordinates?: unknown[] } };
    const p = f?.properties, c = f?.geometry?.coordinates;
    if (!p || !Array.isArray(c) || (p.kind && p.kind !== 'vessel')) continue;
    const mmsi = String(p.mmsi ?? f.id ?? '').padStart(9, '0');
    const t = Math.min(ts(p.seen) ?? 0, now); if (!t) continue;
    const lat = Number(c[1]), lon = Number(c[0]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    if (!inBounds(lat, lon, query.bounds)) continue;
    out.push(compact({
      id: `openwaters:${mmsi}`, t, basis: 'observed', citation: CITATIONS.openwaters, mmsi, lat, lon,
      sog: num(p.sog), cog: num(p.cog), heading: num(p.heading), nav: num(p.nav_status),
      name: clean(p.name), type: num(p.type), length: num(p.length), beam: num(p.beam),
      dest: clean(p.destination), callsign: clean(p.callsign), imo: num(p.imo), draught: num(p.draught),
    }));
  }
  return out;
}

export async function aisHubVessels(query: AisQuery): Promise<Vessel[]> {
  if (!query.username) throw new FeedError('AISHub username required', 'aishub');
  const { south, west, north, east } = query.bounds;
  const url = withQuery(SOURCES.aishub.ws, {
    username: query.username, format: 1, output: 'json', compress: 0, interval: 30,
    latmin: south, latmax: north, lonmin: west, lonmax: east,
  });
  const raw = await getJson(url, { ...query, timeoutMs: query.timeoutMs ?? 20_000 }) as unknown[];
  const head = raw?.[0] as { ERROR?: unknown; ERROR_MESSAGE?: unknown } | undefined;
  if (!head || head.ERROR) throw new FeedError('AISHub: ' + String(head?.ERROR_MESSAGE ?? 'unexpected response').slice(0, 120), 'aishub');
  const rows = Array.isArray(raw[1]) ? raw[1] as Record<string, unknown>[] : [];
  const out: Vessel[] = [];
  for (const v of rows) {
    const mmsi = String(v.MMSI).padStart(9, '0'), t = ts(v.TIME);
    const lat = Number(v.LATITUDE), lon = Number(v.LONGITUDE);
    if (!t || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const size = dims(v as { A?: unknown; B?: unknown; C?: unknown; D?: unknown });
    out.push(compact({
      id: `aishub:${mmsi}`, t, basis: 'observed', citation: CITATIONS.aishub, mmsi, lat, lon,
      sog: Number(v.SOG) || undefined, cog: Number(v.COG) || undefined, heading: Number(v.HEADING) || undefined,
      nav: v.NAVSTAT == null ? undefined : Number(v.NAVSTAT),
      name: clean(v.NAME), type: Number(v.TYPE) || undefined, ...size,
      dest: clean(v.DEST), callsign: clean(v.CALLSIGN), imo: Number(v.IMO) || undefined, draught: Number(v.DRAUGHT) || undefined,
    }));
  }
  return out;
}

export const AISSTREAM_URL = SOURCES.aisstream.stream;

export function aisStreamSubscribe(bounds: Bounds, apiKey: string): Record<string, unknown> {
  return {
    APIKey: apiKey,
    BoundingBoxes: [[[bounds.south, bounds.west], [bounds.north, bounds.east]]],
    FilterMessageTypes: ['PositionReport', 'StandardClassBPositionReport', 'ExtendedClassBPositionReport', 'ShipStaticData', 'StaticDataReport'],
  };
}

export function parseAisStreamMessage(raw: unknown, now = Date.now()): AisStreamUpdate | { error: string } | undefined {
  const m = raw as { error?: unknown; MetaData?: Record<string, unknown>; Message?: Record<string, Record<string, unknown>>; MessageType?: string };
  if (m?.error) return { error: String(m.error).slice(0, 120) };
  if (!m?.MetaData || !m.Message || !m.MessageType) return undefined;
  const meta = m.MetaData, b = m.Message[m.MessageType];
  if (!b || b.Valid === false) return undefined;
  const mmsi = String(meta.MMSI ?? b.UserID).padStart(9, '0');
  const stamp = String(meta.time_utc ?? '').replace(/^(\S+) (\d\d:\d\d:\d\d)(\.\d{1,3})?\d* .*$/, '$1T$2$3Z');
  const t = Math.min(ts(stamp) ?? now, now);
  if (m.MessageType === 'ShipStaticData') {
    const size = dims(b.Dimension as { A?: unknown; B?: unknown; C?: unknown; D?: unknown });
    return compact({ mmsi, kind: 'static' as const, t, name: clean(b.Name), type: num(b.Type), ...size, dest: clean(b.Destination), callsign: clean(b.CallSign), imo: num(b.ImoNumber), draught: num(b.MaximumStaticDraught) });
  }
  if (m.MessageType === 'StaticDataReport') {
    const a = b.ReportA as Record<string, unknown> | undefined, r = b.ReportB as Record<string, unknown> | undefined;
    const size = dims(r?.Dimension as { A?: unknown; B?: unknown; C?: unknown; D?: unknown });
    return compact({
      mmsi, kind: 'static' as const, t,
      name: a?.Valid ? clean(a.Name) : undefined,
      type: r?.Valid ? num(r.ShipType) : undefined,
      callsign: r?.Valid ? clean(r.CallSign) : undefined,
      ...size,
    });
  }
  if (m.MessageType === 'ExtendedClassBPositionReport') {
    const size = dims(b.Dimension as { A?: unknown; B?: unknown; C?: unknown; D?: unknown });
    return compact({
      mmsi, kind: 'position' as const, t, lat: num(b.Latitude), lon: num(b.Longitude), sog: num(b.Sog), cog: num(b.Cog), heading: num(b.TrueHeading),
      name: clean(b.Name), type: num(b.Type), ...size,
    });
  }
  return compact({
    mmsi, kind: 'position' as const, t, lat: num(b.Latitude), lon: num(b.Longitude), sog: num(b.Sog), cog: num(b.Cog), heading: num(b.TrueHeading),
    nav: m.MessageType === 'PositionReport' ? num(b.NavigationalStatus) : undefined,
    name: clean(meta.ShipName),
  });
}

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

/** Longest plausible hull for an AIS ship type, in metres. */
function typeMaxLength(type?: number): number {
  if (type == null || type === 0) return 450;
  if (type === 50) return 45;
  if (type === 31 || type === 32 || type === 51 || type === 52) return 90;
  if (type === 36 || type === 37) return 100;
  if (type === 30) return 120;
  if (type === 55 || (type >= 40 && type <= 49)) return 160;
  if (type >= 60 && type <= 69) return 360;
  return 450;
}

/** AIS length and beam, or nothing when the reported size cannot belong to that ship type. */
export function saneShipSize(length?: number, beam?: number, type?: number): { length?: number; beam?: number } {
  const L = Number.isFinite(length) && (length as number) >= 3 && (length as number) <= typeMaxLength(type) ? length : undefined;
  let B = Number.isFinite(beam) && (beam as number) >= 1 && (beam as number) <= 70 ? beam : undefined;
  if (L != null && B != null && B > L) B = undefined;
  return { length: L, beam: B };
}

/** Ship stations use a 9-digit MMSI whose first digit is 2–7. */
export function shipMmsi(mmsi: string): boolean {
  return /^[2-7]\d{8}$/.test(mmsi);
}

function asFinite(v: unknown): number | undefined {
  if (v == null || v === '') return undefined;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : undefined;
}

function aisPos(lat?: number, lon?: number): { lat: number; lon: number } | undefined {
  if (lat == null || lon == null || !Number.isFinite(lat) || !Number.isFinite(lon)) return undefined;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return undefined;
  return { lat, lon };
}

function aisSog(v?: number): number | undefined {
  return v != null && v >= 0 && v < 102 ? v : undefined;
}

function aisCourse(v?: number): number | undefined {
  return v != null && v >= 0 && v < 360 ? v : undefined;
}

function aisNav(v?: number): number | undefined {
  return v != null && Number.isInteger(v) && v >= 0 && v <= 14 ? v : undefined;
}

function aisDraught(v?: number): number | undefined {
  return v != null && v > 0 && v <= 25.5 ? v : undefined;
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
    if (!shipMmsi(mmsi)) continue;
    const t = Math.min(ts(p.seen) ?? 0, now); if (!t) continue;
    const pos = aisPos(Number(c[1]), Number(c[0]));
    if (!pos || !inBounds(pos.lat, pos.lon, query.bounds)) continue;
    const type = num(p.type), size = saneShipSize(num(p.length), num(p.beam), type);
    out.push(compact({
      id: `openwaters:${mmsi}`, t, basis: 'observed', citation: CITATIONS.openwaters, mmsi, lat: pos.lat, lon: pos.lon,
      sog: aisSog(num(p.sog)), cog: aisCourse(num(p.cog)), heading: aisCourse(num(p.heading)), nav: aisNav(num(p.nav_status)),
      name: clean(p.name), type, length: size.length, beam: size.beam,
      dest: clean(p.destination), callsign: clean(p.callsign), imo: num(p.imo), draught: aisDraught(num(p.draught)),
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
    if (!t || !shipMmsi(mmsi)) continue;
    const pos = aisPos(asFinite(v.LATITUDE), asFinite(v.LONGITUDE));
    if (!pos) continue;
    const type = Number(v.TYPE) || undefined, raw = dims(v as { A?: unknown; B?: unknown; C?: unknown; D?: unknown }), size = saneShipSize(raw.length, raw.beam, type);
    out.push(compact({
      id: `aishub:${mmsi}`, t, basis: 'observed', citation: CITATIONS.aishub, mmsi, lat: pos.lat, lon: pos.lon,
      sog: aisSog(asFinite(v.SOG)), cog: aisCourse(asFinite(v.COG)), heading: aisCourse(asFinite(v.HEADING)),
      nav: aisNav(asFinite(v.NAVSTAT)),
      name: clean(v.NAME), type, length: size.length, beam: size.beam,
      dest: clean(v.DEST), callsign: clean(v.CALLSIGN), imo: Number(v.IMO) || undefined, draught: aisDraught(asFinite(v.DRAUGHT)),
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
  if (!shipMmsi(mmsi)) return undefined;
  const stamp = String(meta.time_utc ?? '').replace(/^(\S+) (\d\d:\d\d:\d\d)(\.\d{1,3})?\d* .*$/, '$1T$2$3Z');
  const t = Math.min(ts(stamp) ?? now, now);
  if (m.MessageType === 'ShipStaticData') {
    const type = num(b.Type), raw = dims(b.Dimension as { A?: unknown; B?: unknown; C?: unknown; D?: unknown }), size = saneShipSize(raw.length, raw.beam, type);
    return compact({ mmsi, kind: 'static' as const, t, name: clean(b.Name), type, length: size.length, beam: size.beam, dest: clean(b.Destination), callsign: clean(b.CallSign), imo: num(b.ImoNumber), draught: aisDraught(num(b.MaximumStaticDraught)) });
  }
  if (m.MessageType === 'StaticDataReport') {
    const a = b.ReportA as Record<string, unknown> | undefined, r = b.ReportB as Record<string, unknown> | undefined;
    const type = r?.Valid ? num(r.ShipType) : undefined, raw = dims(r?.Dimension as { A?: unknown; B?: unknown; C?: unknown; D?: unknown }), size = saneShipSize(raw.length, raw.beam, type);
    return compact({
      mmsi, kind: 'static' as const, t,
      name: a?.Valid ? clean(a.Name) : undefined,
      type,
      callsign: r?.Valid ? clean(r.CallSign) : undefined,
      length: size.length, beam: size.beam,
    });
  }
  const pos = aisPos(num(b.Latitude), num(b.Longitude));
  if (!pos) return undefined;
  if (m.MessageType === 'ExtendedClassBPositionReport') {
    const type = num(b.Type), raw = dims(b.Dimension as { A?: unknown; B?: unknown; C?: unknown; D?: unknown }), size = saneShipSize(raw.length, raw.beam, type);
    return compact({
      mmsi, kind: 'position' as const, t, lat: pos.lat, lon: pos.lon, sog: aisSog(num(b.Sog)), cog: aisCourse(num(b.Cog)), heading: aisCourse(num(b.TrueHeading)),
      name: clean(b.Name), type, length: size.length, beam: size.beam,
    });
  }
  return compact({
    mmsi, kind: 'position' as const, t, lat: pos.lat, lon: pos.lon, sog: aisSog(num(b.Sog)), cog: aisCourse(num(b.Cog)), heading: aisCourse(num(b.TrueHeading)),
    nav: m.MessageType === 'PositionReport' ? aisNav(num(b.NavigationalStatus)) : undefined,
    name: clean(meta.ShipName),
  });
}

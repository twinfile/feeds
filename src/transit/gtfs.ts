import { inflateRawSync } from 'node:zlib';
import { CITATIONS, SOURCES, fill } from '../catalog.js';
import { FeedError } from '../error.js';
import { getBytes, nowOf } from '../http.js';
import { compact, csv, inBounds } from '../parse.js';
import type { Bounds, FeedIo } from '../types/record.js';
import type { GtfsRoute, GtfsStop, TransitTripUpdate, TransitVehicle } from '../types/transit.js';
import { pb, pbMsg, pbNum, pbStr } from './protobuf.js';

export interface GtfsRealtimeQuery extends FeedIo {
  url?: string;
  agency?: string;
  slug?: string;
  bounds?: Bounds;
}

export interface GtfsZipQuery extends FeedIo {
  url?: string;
  agency?: string;
  slug?: string;
}

function agencyUrl(agencyId: string | undefined, field: 'vehicles' | 'tripUpdates' | 'zip', slug?: string): string {
  if (!agencyId) throw new FeedError('GTFS agency or url required', 'gtfs');
  const agency = SOURCES.gtfs.agencies[agencyId];
  if (!agency) throw new FeedError(`unknown GTFS agency ${agencyId}`, 'gtfs');
  const template = agency[field];
  if (!template) throw new FeedError(`GTFS agency ${agencyId} has no ${field} URL`, 'gtfs');
  return template.includes('{') ? fill(template, { slug: slug ?? '' }, false) : template;
}

function asBuffer(buf: Buffer | Uint8Array): Buffer {
  return Buffer.isBuffer(buf) ? buf : Buffer.from(buf);
}

/** GTFS-realtime VehiclePositions. */
export function parseVehiclePositions(buf: Buffer | Uint8Array, query: FeedIo & { bounds?: Bounds } = {}): { t?: number; vehicles: TransitVehicle[] } {
  const feed = pb(asBuffer(buf)), head = pbMsg(feed, 1), vehicles: TransitVehicle[] = [];
  const feedT = pbNum(head, 3);
  const t0 = feedT ? feedT * 1000 : nowOf(query);
  for (const e of feed.get(2) ?? []) {
    if (!Buffer.isBuffer(e)) continue;
    const ent = pb(e), v = pbMsg(ent, 4), pos = pbMsg(v, 2), trip = pbMsg(v, 1), desc = pbMsg(v, 8);
    const lat = pbNum(pos, 1), lon = pbNum(pos, 2);
    if (lat == null || lon == null || (!lat && !lon)) continue;
    if (query.bounds && !inBounds(lat, lon, query.bounds)) continue;
    const id = pbStr(desc, 1) ?? pbStr(ent, 1) ?? '';
    if (!id) continue;
    const stamp = pbNum(v, 5);
    vehicles.push(compact({
      id: `gtfs-rt:${id}`,
      t: stamp ? stamp * 1000 : t0,
      basis: 'observed',
      citation: CITATIONS.gtfsRt,
      vehicleId: id,
      label: pbStr(desc, 2),
      trip: pbStr(trip, 1),
      route: pbStr(trip, 5),
      lat,
      lon,
      bearing: pbNum(pos, 3),
      speed: pbNum(pos, 5),
      status: pbNum(v, 4),
      stop: pbStr(v, 7),
      occupancy: pbNum(v, 9),
    }));
  }
  return { t: feedT ? feedT * 1000 : undefined, vehicles };
}

/** GTFS-realtime TripUpdates. Arrival time wins; otherwise departure. */
export function parseTripUpdates(buf: Buffer | Uint8Array, query: FeedIo = {}): { t?: number; trips: TransitTripUpdate[] } {
  const feed = pb(asBuffer(buf)), head = pbMsg(feed, 1), trips: TransitTripUpdate[] = [];
  const feedT = pbNum(head, 3);
  const t0 = feedT ? feedT * 1000 : nowOf(query);
  for (const e of feed.get(2) ?? []) {
    if (!Buffer.isBuffer(e)) continue;
    const tu = pbMsg(pb(e), 3); if (!tu) continue;
    const trip = pbMsg(tu, 1), veh = pbMsg(tu, 3), stops: TransitTripUpdate['stops'] = [];
    for (const raw of tu.get(2) ?? []) {
      if (!Buffer.isBuffer(raw)) continue;
      const stu = pb(raw), stop = pbStr(stu, 4); if (!stop) continue;
      const arr = pbMsg(stu, 2), dep = pbMsg(stu, 3), when = pbNum(arr, 2) ?? pbNum(dep, 2);
      stops.push({ stop, t: when ? when * 1000 : undefined, delay: pbNum(arr, 1) ?? pbNum(dep, 1) });
    }
    if (!stops.length) continue;
    const ts0 = pbNum(tu, 4);
    const tripId = pbStr(trip, 1);
    trips.push(compact({
      id: `gtfs-rt-trip:${tripId ?? pbStr(veh, 1) ?? trips.length}`,
      t: ts0 ? ts0 * 1000 : t0,
      basis: 'estimated',
      citation: CITATIONS.gtfsRt,
      trip: tripId,
      route: pbStr(trip, 5),
      dir: pbNum(trip, 6),
      vehicle: pbStr(veh, 1),
      stops,
    }));
  }
  return { t: feedT ? feedT * 1000 : undefined, trips };
}

/** Read selected files from a GTFS zip (central directory, stored or deflated; no zip64). */
export function unzip(buf: Buffer | Uint8Array, names: string[]): Record<string, string> {
  const body = asBuffer(buf);
  const out: Record<string, string> = {};
  let e = body.length - 22;
  while (e >= 0 && body.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new FeedError('not a zip file', 'gtfs');
  let p = body.readUInt32LE(e + 16);
  const n = body.readUInt16LE(e + 10);
  for (let k = 0; k < n && body.readUInt32LE(p) === 0x02014b50; k++) {
    const method = body.readUInt16LE(p + 10), size = body.readUInt32LE(p + 20);
    const nl = body.readUInt16LE(p + 28), xl = body.readUInt16LE(p + 30), cl = body.readUInt16LE(p + 32);
    const off = body.readUInt32LE(p + 42);
    const name = body.toString('utf8', p + 46, p + 46 + nl);
    if (names.includes(name)) {
      const data = off + 30 + body.readUInt16LE(off + 26) + body.readUInt16LE(off + 28);
      const chunk = body.subarray(data, data + size);
      out[name] = (method === 8 ? inflateRawSync(chunk, { maxOutputLength: 50e6 }) : chunk).toString('utf8');
    }
    p += 46 + nl + xl + cl;
  }
  return out;
}

export function parseGtfsRoutes(zip: Buffer | Uint8Array): Record<string, GtfsRoute> {
  const files = unzip(zip, ['routes.txt']), out: Record<string, GtfsRoute> = {};
  for (const row of csv(files['routes.txt'] ?? '')) {
    if (!row.route_id) continue;
    out[row.route_id] = compact({
      name: row.route_long_name || row.route_short_name || row.route_id,
      color: row.route_color && /^[0-9a-f]{6}$/i.test(row.route_color) ? '#' + row.route_color : undefined,
      short: row.route_short_name || undefined,
      type: row.route_type === '' || row.route_type == null ? undefined : +row.route_type,
    });
  }
  return out;
}

export function parseGtfsStops(zip: Buffer | Uint8Array, bounds?: Bounds): GtfsStop[] {
  const files = unzip(zip, ['stops.txt']), out: GtfsStop[] = [];
  for (const row of csv(files['stops.txt'] ?? '')) {
    const lat = Number(row.stop_lat), lon = Number(row.stop_lon), id = row.stop_id;
    if (!id || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    if (bounds && !inBounds(lat, lon, bounds)) continue;
    out.push(compact({ id, name: row.stop_name || id, lat, lon, locationType: row.location_type || undefined }));
  }
  return out;
}

export async function vehiclePositions(query: GtfsRealtimeQuery): Promise<{ t?: number; vehicles: TransitVehicle[] }> {
  const url = query.url ?? agencyUrl(query.agency, 'vehicles', query.slug);
  const buf = await getBytes(url, { ...query, timeoutMs: query.timeoutMs ?? 12_000 });
  return parseVehiclePositions(buf, query);
}

export async function tripUpdates(query: GtfsRealtimeQuery): Promise<{ t?: number; trips: TransitTripUpdate[] }> {
  const url = query.url ?? agencyUrl(query.agency, 'tripUpdates', query.slug);
  const buf = await getBytes(url, { ...query, timeoutMs: query.timeoutMs ?? 12_000 });
  return parseTripUpdates(buf, query);
}

export function isGtfsZipBytes(bytes: Buffer | Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b;
}

/** Download a GTFS zip and fail if the body is not a zip archive. */
export async function fetchGtfsZip(query: GtfsZipQuery): Promise<Uint8Array> {
  const url = query.url ?? agencyUrl(query.agency, 'zip', query.slug);
  const zip = await getBytes(url, {
    ...query,
    timeoutMs: query.timeoutMs ?? 60_000,
    maxBytes: query.maxBytes ?? 80_000_000,
  }, { accept: 'application/zip,application/octet-stream,*/*' });
  if (!isGtfsZipBytes(zip)) throw new FeedError(`GTFS download returned non-zip body for ${url}`, 'gtfs');
  return zip;
}

export async function gtfsRoutes(query: GtfsZipQuery): Promise<Record<string, GtfsRoute>> {
  const url = query.url ?? agencyUrl(query.agency, 'zip', query.slug);
  const zip = await getBytes(url, { ...query, timeoutMs: query.timeoutMs ?? 60_000, maxBytes: query.maxBytes ?? 50_000_000 });
  return parseGtfsRoutes(zip);
}

export async function gtfsStops(query: GtfsZipQuery & { bounds?: Bounds }): Promise<GtfsStop[]> {
  const url = query.url ?? agencyUrl(query.agency, 'zip', query.slug);
  const zip = await getBytes(url, { ...query, timeoutMs: query.timeoutMs ?? 60_000, maxBytes: query.maxBytes ?? 50_000_000 });
  return parseGtfsStops(zip, query.bounds);
}

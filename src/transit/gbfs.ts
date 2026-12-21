import { CITATIONS, SOURCES } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson, nowOf } from '../http.js';
import { compact, inBounds, ts } from '../parse.js';
import type { Bounds, FeedIo } from '../types/record.js';
import type { BikeStation } from '../types/transit.js';

export interface GbfsStationsQuery extends FeedIo {
  system?: string;
  infoUrl?: string;
  statusUrl?: string;
  bounds?: Bounds;
  ebikeTypeIds?: string[];
}

function gbfsUrls(query: GbfsStationsQuery): { infoUrl: string; statusUrl: string } {
  if (query.system) {
    const system = SOURCES.gbfs.systems[query.system];
    if (!system) throw new FeedError(`unknown GBFS system ${query.system}`, 'gbfs');
    return { infoUrl: system.info, statusUrl: system.status };
  }
  if (query.infoUrl && query.statusUrl) return { infoUrl: query.infoUrl, statusUrl: query.statusUrl };
  throw new FeedError('GBFS system or infoUrl/statusUrl required', 'gbfs');
}

function label(name: unknown, fallback: string): string {
  if (Array.isArray(name)) {
    const row = name.find((item: { language?: string }) => item.language === 'en') ?? name[0];
    return String((row as { text?: string } | undefined)?.text ?? fallback);
  }
  return String(name ?? fallback);
}

function ebikesOf(status: Record<string, unknown>, extra: string[] = []): number {
  if (typeof status.num_ebikes_available === 'number') return status.num_ebikes_available;
  const types = status.num_bikes_available_types as Record<string, number> | undefined;
  if (types) return +(types.ebike ?? types.electric ?? 0);
  const vehicles = status.vehicle_types_available as { vehicle_type_id?: string; count?: number }[] | undefined;
  if (!vehicles) return 0;
  const extraRe = extra.length ? new RegExp(extra.map((id) => id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'i') : undefined;
  return vehicles.filter((row) => {
    const id = String(row.vehicle_type_id);
    return /e-?bike|electric/i.test(id) || Boolean(extraRe?.test(id));
  }).reduce((n, row) => n + (row.count ?? 0), 0);
}

export async function gbfsStations(query: GbfsStationsQuery): Promise<BikeStation[]> {
  const urls = gbfsUrls(query);
  const info = await getJson(urls.infoUrl, query) as { data?: { stations?: Record<string, unknown>[] } };
  const status = await getJson(urls.statusUrl, query) as { last_updated?: number; data?: { stations?: Record<string, unknown>[] } };
  const stations = info.data?.stations;
  const live = status.data?.stations;
  if (!stations || !live) throw new FeedError('GBFS station feeds missing', 'gbfs');
  const by = new Map(live.map((row) => [String(row.station_id), row]));
  const feed = ts(status.last_updated) ?? nowOf(query);
  const out: BikeStation[] = [];
  for (const station of stations) {
    const id = String(station.station_id);
    const row = by.get(id);
    const lat = Number(station.lat), lon = Number(station.lon);
    if (!row || !row.is_installed || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    if (query.bounds && !inBounds(lat, lon, query.bounds)) continue;
    const reported = ts(row.last_reported);
    out.push(compact({
      id: `gbfs:${id}`,
      t: reported && reported > 1e12 ? reported : feed,
      basis: 'observed',
      citation: CITATIONS.gbfs,
      name: label(station.name, id),
      lat,
      lon,
      bikes: Number(row.num_vehicles_available ?? row.num_bikes_available ?? 0),
      ebikes: ebikesOf(row, query.ebikeTypeIds),
      docks: row.num_docks_available == null ? undefined : Number(row.num_docks_available),
      capacity: station.capacity == null ? undefined : Number(station.capacity),
      renting: Boolean(row.is_renting),
      returning: Boolean(row.is_returning),
    }));
  }
  return out;
}

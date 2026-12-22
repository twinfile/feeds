import { CITATIONS, SOURCES } from '../catalog.js';
import { getText, nowOf } from '../http.js';
import { compact, csv, inBounds } from '../parse.js';
import type { Bounds, FeedIo } from '../types/record.js';
import type { MobilityHub } from '../types/transit.js';

export interface SmartHubsQuery extends FeedIo {
  bounds?: Bounds;
}

const DMS = /^(\d+)\s*°\s*(\d+)\s*'\s*([\d.]+)\s*"\s*([NSEW])$/i;

function dmsPart(raw: string): number | undefined {
  const match = DMS.exec(raw.trim());
  if (!match) return undefined;
  const deg = Number(match[1]), min = Number(match[2]), sec = Number(match[3]), hemi = match[4];
  if (!hemi || ![deg, min, sec].every(Number.isFinite)) return undefined;
  const sign = /[SW]/i.test(hemi) ? -1 : 1;
  return sign * (deg + min / 60 + sec / 3600);
}

/** Parse a SmartHubs `lat, lon` pair written as degrees, minutes, and seconds. */
export function parseDmsPair(raw: string): { lat: number; lon: number } | undefined {
  const [latRaw, lonRaw] = raw.split(',');
  if (!latRaw || !lonRaw) return undefined;
  const lat = dmsPart(latRaw), lon = dmsPart(lonRaw);
  if (lat === undefined || lon === undefined) return undefined;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return undefined;
  return { lat, lon };
}

function hubId(name: string, used: Set<string>): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'hub';
  let id = base, n = 2;
  while (used.has(id)) {
    id = `${base}-${n}`;
    n += 1;
  }
  used.add(id);
  return id;
}

function networksOf(raw: string | undefined): string[] | undefined {
  const networks = (raw ?? '').split(',').map((part) => part.trim()).filter(Boolean);
  return networks.length ? networks : undefined;
}

/** Parse the SmartHubs semicolon CSV into cited hub records. */
export function parseSmartHubsCsv(text: string, query: SmartHubsQuery = {}): MobilityHub[] {
  const now = nowOf(query), used = new Set<string>(), out: MobilityHub[] = [];
  for (const row of csv(text, ';')) {
    const name = row['Name of Hub']?.trim();
    const point = parseDmsPair(row.Coordinates ?? '');
    if (!name || !point) continue;
    if (query.bounds && !inBounds(point.lat, point.lon, query.bounds)) continue;
    out.push(compact({
      id: `smart-hubs:${hubId(name, used)}`,
      t: now,
      basis: 'historical',
      citation: CITATIONS.smartHubs,
      name,
      lat: point.lat,
      lon: point.lon,
      city: row.City?.trim() || undefined,
      country: row.Country?.trim() || undefined,
      description: row['Short Description']?.trim() || undefined,
      networks: networksOf(row.Networks),
    }));
  }
  return out;
}

/** Neighborhood mobility hubs from the SmartHubs open data export. */
export async function smartHubs(query: SmartHubsQuery = {}): Promise<MobilityHub[]> {
  const text = await getText(SOURCES.smartHubs.csv, { ...query, timeoutMs: query.timeoutMs ?? 40_000 });
  return parseSmartHubsCsv(text, query);
}

import { CITATIONS, SOURCES, fill, withQuery } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson } from '../http.js';
import { compact, inBounds, zonedTime } from '../parse.js';
import type { Bounds, FeedIo, Point } from '../types/record.js';
import type { WildlifeObservation } from '../types/science.js';

export interface EbirdQuery extends FeedIo {
  at: Point;
  tz: string;
  apiKey: string;
  bounds?: Bounds;
  distKm?: number;
  backDays?: number;
  maxResults?: number;
}

function obsTime(value: unknown, tz: string): number | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const m = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}(?::\d{2})?))?/.exec(value.trim());
  if (!m) return undefined;
  return zonedTime(m[1]!, m[2] ?? '00:00', tz);
}

function parseObs(rows: unknown, query: EbirdQuery, notable: Set<string>): WildlifeObservation[] {
  if (!Array.isArray(rows)) return [];
  const out: WildlifeObservation[] = [];
  const seen = new Set<string>();
  for (const row of rows as Record<string, unknown>[]) {
    const t = obsTime(row.obsDt, query.tz);
    const lat = Number(row.lat), lon = Number(row.lng);
    const key = String(row.locId ?? '') + String(row.speciesCode ?? '');
    if (!t || row.locationPrivate || row.obsValid === false || seen.has(key) || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    if (query.bounds && !inBounds(lat, lon, query.bounds)) continue;
    seen.add(key);
    out.push(compact({
      id: `ebird:${key}`,
      t,
      basis: 'observed',
      citation: CITATIONS.ebird,
      name: String(row.comName ?? row.sciName ?? key),
      species: row.sciName ? String(row.sciName) : undefined,
      group: 'Bird',
      lat,
      lon,
      count: row.howMany == null ? undefined : Number(row.howMany),
      place: row.locName ? String(row.locName) : undefined,
      notable: notable.has(String(row.speciesCode)) || undefined,
      url: row.locId ? fill(SOURCES.ebird.hotspotPage, { id: String(row.locId) }, false) : undefined,
    }));
  }
  return out;
}

export async function ebirdObservations(query: EbirdQuery): Promise<WildlifeObservation[]> {
  if (!query.apiKey) throw new FeedError('eBird API key required', 'ebird');
  const q = {
    lat: query.at.lat.toFixed(3), lng: query.at.lon.toFixed(3),
    dist: query.distKm ?? 30, back: query.backDays ?? 2, maxResults: query.maxResults ?? 400, hotspot: 'true',
  };
  const headers = { 'x-ebirdapitoken': query.apiKey };
  const recentUrl = withQuery(SOURCES.ebird.recent, q);
  const notableUrl = withQuery(SOURCES.ebird.notable, { ...q, detail: 'simple' });
  const [recent, notable] = await Promise.all([
    getJson(recentUrl, query, headers),
    getJson(notableUrl, query, headers),
  ]);
  const rare = new Set((Array.isArray(notable) ? notable : []).map((row: { speciesCode?: string }) => String(row.speciesCode ?? '')));
  return parseObs([...(Array.isArray(notable) ? notable : []), ...(Array.isArray(recent) ? recent : [])], query, rare);
}

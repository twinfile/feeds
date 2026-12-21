import { z } from 'zod';
import { CITATIONS, SOURCES } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson, nowOf } from '../http.js';
import { compact, ts } from '../parse.js';
import type { FeedIo } from '../types/record.js';
import type { AlertSeverity, WeatherAlert } from '../types/alerts.js';

const featureSchema = z.object({
  geometry: z.object({
    type: z.string(),
    coordinates: z.unknown(),
  }).passthrough().nullable().optional(),
  properties: z.object({
    id: z.string().optional(),
    event: z.string().optional(),
    status: z.string().optional(),
    messageType: z.string().optional(),
    severity: z.string().optional(),
    urgency: z.string().optional(),
    certainty: z.string().optional(),
    senderName: z.string().optional(),
    areaDesc: z.string().optional(),
    headline: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
    sent: z.string().optional(),
    onset: z.string().nullable().optional(),
    effective: z.string().nullable().optional(),
    ends: z.string().nullable().optional(),
    expires: z.string().nullable().optional(),
    parameters: z.object({
      NWSheadline: z.array(z.string()).optional(),
    }).passthrough().optional(),
  }).passthrough(),
}).passthrough();

const collectionSchema = z.object({
  features: z.array(featureSchema).optional(),
}).passthrough();

export interface AlertsQuery extends FeedIo {
  zones?: string[];
  point?: { lat: number; lon: number };
  areas?: string[];
  events?: string[];
}

function severityOf(name: string, severity?: string): AlertSeverity {
  let sev: AlertSeverity = severity === 'Extreme' ? 3 : severity === 'Severe' ? 2 : severity === 'Moderate' ? 1 : 0;
  if (/Tornado Warning|Flash Flood Emergency|Hurricane Warning|Blizzard Warning|Tsunami Warning/.test(name)) sev = 3;
  else if (/Warning$/.test(name) && sev < 2 && !/Gale|Small Craft|Storm Warning|Freez/.test(name)) sev = 2;
  return sev;
}

function ringOf(geometry: { type: string; coordinates: unknown } | null | undefined): [number, number][] | undefined {
  if (!geometry) return undefined;
  const coords = geometry.coordinates;
  if (geometry.type === 'Polygon' && Array.isArray(coords) && Array.isArray(coords[0])) {
    return (coords[0] as number[][]).map(([x, y]) => [y!, x!]);
  }
  if (geometry.type === 'MultiPolygon' && Array.isArray(coords) && Array.isArray(coords[0]) && Array.isArray(coords[0][0])) {
    return (coords[0][0] as number[][]).map(([x, y]) => [y!, x!]);
  }
  return undefined;
}

function centroid(ring: [number, number][]): { lat: number; lon: number } {
  const [lat, lon] = ring.reduce((s, q) => [s[0] + q[0] / ring.length, s[1] + q[1] / ring.length], [0, 0]);
  return { lat, lon };
}

export function parseNwsAlerts(raw: unknown, now = Date.now()): WeatherAlert[] {
  const parsed = collectionSchema.safeParse(raw);
  if (!parsed.success) throw new FeedError('NWS alerts payload is not a feature collection', 'nws');
  const out: WeatherAlert[] = [], seen = new Set<string>();
  for (const feature of parsed.data.features ?? []) {
    const p = feature.properties;
    if (p.status !== 'Actual' || p.messageType === 'Cancel') continue;
    const end = ts(p.ends) ?? ts(p.expires);
    if (end && end < now) continue;
    const start = ts(p.onset) ?? ts(p.effective);
    const name = p.event ?? '';
    if (!name || !p.id) continue;
    const area = p.areaDesc ?? '';
    const key = name + area + String(start ?? '');
    if (seen.has(key)) continue;
    seen.add(key);
    const ring = ringOf(feature.geometry ?? undefined);
    const c = ring ? centroid(ring) : undefined;
    const headline = p.parameters?.NWSheadline?.[0] ?? p.headline ?? undefined;
    out.push(compact({
      id: `nws:${p.id}`,
      t: ts(p.sent) ?? now,
      basis: p.certainty === 'Observed' ? 'observed' : 'estimated',
      citation: CITATIONS.nws,
      event: name,
      headline: headline || undefined,
      description: p.description ?? undefined,
      area,
      start,
      end,
      expires: end ?? ts(p.expires),
      severity: severityOf(name, p.severity),
      urgency: p.urgency,
      certainty: p.certainty,
      office: p.senderName,
      lat: c?.lat,
      lon: c?.lon,
      polygon: ring,
      url: CITATIONS.nws.url,
    }));
  }
  return out;
}

export function nwsActiveAlertsUrl(query: Pick<AlertsQuery, 'zones' | 'point' | 'areas' | 'events'>): string {
  if (query.zones?.length) return `${SOURCES.nws.alerts}?zone=${query.zones.map(encodeURIComponent).join(',')}`;
  if (query.point) return `${SOURCES.nws.alerts}?point=${query.point.lat},${query.point.lon}`;
  const params = new URLSearchParams({ status: 'actual', message_type: 'alert' });
  for (const area of query.areas ?? []) params.append('area', area);
  for (const event of query.events ?? []) params.append('event', event);
  return `${SOURCES.nws.alerts}?${params.toString()}`;
}

/** Raw NWS GeoJSON for ingest pipelines that keep provider features. */
export async function fetchNwsActiveAlerts(query: AlertsQuery = {}): Promise<unknown> {
  return getJson(nwsActiveAlertsUrl(query), query, { accept: 'application/geo+json' });
}

/** Active NWS alerts for forecast/county zones, a point, or US areas. */
export async function alertsActive(query: AlertsQuery): Promise<WeatherAlert[]> {
  if (!query.zones?.length && !query.point && query.areas === undefined) throw new FeedError('alerts need zones, a point, or areas', 'nws');
  return parseNwsAlerts(await fetchNwsActiveAlerts(query), nowOf(query));
}

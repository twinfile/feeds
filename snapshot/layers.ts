import {
  airNowMonitors,
  CITATIONS,
  fetchNwsActiveAlerts,
  fetchSafecastMeasurements,
  fetchUsgsFeed,
  fires,
  parseNwsAlerts,
  parseQuakes,
  waterGauges,
} from '../src/index.js';
import type { FeedIo } from '../src/types/record.js';
import { secret } from './env.js';
import {
  citeProps,
  collectionOf,
  pointGeometry,
  polygonGeometry,
  type SnapshotCollection,
  type SnapshotFeature,
  type Position,
} from './geojson.js';
import { prefetchZones, zoneUrlsOf, zonesGeometry } from './nws-zones.js';

export const CONUS = { south: 24.396308, west: -124.848974, north: 49.384358, east: -66.885444 };

export interface SnapshotLayer {
  id: string;
  title: string;
  description: string;
  license: string;
  licenseHref: string;
  attribution: string;
  producer: string;
  producerUrl: string;
  emptyColumns: string[];
  optionalEnv?: string[];
  load: (io: FeedIo, env: NodeJS.ProcessEnv) => Promise<SnapshotCollection>;
}

function pointFeature(
  lon: number,
  lat: number,
  properties: SnapshotFeature['properties'],
): SnapshotFeature {
  return { type: 'Feature', properties, geometry: pointGeometry(lon, lat) };
}

async function loadEarthquakes(io: FeedIo): Promise<SnapshotCollection> {
  const raw = await fetchUsgsFeed('summary/all_day.geojson', io);
  const features = parseQuakes(raw, io.now?.() ?? Date.now()).map((row) => pointFeature(row.lon, row.lat, {
    id: row.id,
    t: row.t,
    basis: row.basis,
    mag: row.mag,
    place: row.place,
    depthKm: row.depthKm,
    kind: row.kind,
    url: row.url ?? null,
    ...citeProps(row.citation),
  }));
  return collectionOf(features);
}

async function loadFires(io: FeedIo): Promise<SnapshotCollection> {
  const rows = await fires({ ...io, region: 'usa', limit: 100_000, maxAgeMs: 36 * 3600e3 });
  return collectionOf(rows.map((row) => pointFeature(row.lon, row.lat, {
    id: row.id,
    t: row.t,
    basis: row.basis,
    satellite: row.satellite ?? null,
    frpMw: row.frpMw ?? null,
    confidence: row.confidence ?? null,
    dayNight: row.dayNight ?? null,
    ...citeProps(row.citation),
  })));
}

async function loadAlerts(io: FeedIo): Promise<SnapshotCollection> {
  const raw = await fetchNwsActiveAlerts({ ...io, areas: [] });
  const rows = parseNwsAlerts(raw, io.now?.() ?? Date.now());
  const featuresById = new Map<string, { properties?: { id?: string; affectedZones?: unknown } }>();
  const collection = raw as { features?: { properties?: { id?: string; affectedZones?: unknown } }[] };
  for (const feature of collection.features ?? []) {
    if (feature.properties?.id) featuresById.set(`nws:${feature.properties.id}`, feature);
  }
  const cache = new Map<string, Promise<Position[][][]>>();
  await prefetchZones([...featuresById.values()].flatMap((feature) => zoneUrlsOf(feature)), io, cache);
  const features: SnapshotFeature[] = [];
  for (const row of rows) {
    const geometry = row.polygon?.length
      ? polygonGeometry(row.polygon)
      : await zonesGeometry(zoneUrlsOf(featuresById.get(row.id) ?? {}), io, cache);
    if (!geometry) continue;
    features.push({
      type: 'Feature',
      geometry,
      properties: {
        id: row.id,
        t: row.t,
        basis: row.basis,
        event: row.event,
        headline: row.headline ?? null,
        area: row.area,
        severity: row.severity,
        ...citeProps(row.citation),
      },
    });
  }
  return collectionOf(features);
}

async function loadAirNow(io: FeedIo): Promise<SnapshotCollection> {
  const rows = await airNowMonitors({ ...io, bounds: CONUS });
  return collectionOf(rows.map((row) => pointFeature(row.lon, row.lat, {
    id: row.id,
    t: row.t,
    basis: row.basis,
    name: row.name,
    agency: row.agency ?? null,
    readings: JSON.stringify(row.readings),
    ...citeProps(row.citation),
  })));
}

async function loadRadiation(io: FeedIo): Promise<SnapshotCollection> {
  const now = io.now?.() ?? Date.now();
  const after = new Date(now - 14 * 864e5).toISOString().slice(0, 10);
  const latest = new Map<string, SnapshotFeature>();
  for (let page = 1; page <= 50; page += 1) {
    const raw = await fetchSafecastMeasurements({ ...io, capturedAfter: after, page, limit: 100 });
    if (!Array.isArray(raw) || raw.length === 0) break;
    for (const item of raw as Record<string, unknown>[]) {
      const lat = Number(item.latitude), lon = Number(item.longitude), value = Number(item.value);
      const t = Date.parse(String(item.captured_at ?? ''));
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || !Number.isFinite(value) || !t) continue;
      const id = `safecast:${item.device_id ?? item.id ?? `${lat},${lon}`}`;
      const prev = latest.get(id);
      if (prev && Number(prev.properties.t) >= t) continue;
      latest.set(id, pointFeature(lon, lat, {
        id,
        t,
        basis: 'observed',
        value,
        unit: typeof item.unit === 'string' ? item.unit : 'cpm',
        ...citeProps(CITATIONS.safecast),
      }));
    }
    if (raw.length < 100) break;
  }
  return collectionOf([...latest.values()]);
}

async function loadWater(io: FeedIo, env: NodeJS.ProcessEnv): Promise<SnapshotCollection> {
  const rows = await waterGauges({
    ...io,
    bounds: CONUS,
    skipWells: true,
    apiKey: secret('USGS_API_KEY', env),
    timeoutMs: 60_000,
  });
  return collectionOf(rows.map((row) => pointFeature(row.lon, row.lat, {
    id: row.id,
    t: row.t,
    basis: row.basis,
    name: row.name ?? null,
    siteType: row.siteType ?? null,
    readings: JSON.stringify(row.readings),
    ...citeProps(row.citation),
  })));
}

const citeCols = ['citation_provider', 'citation_license', 'citation_attribution', 'citation_url'];

export const LAYERS: SnapshotLayer[] = [
  {
    id: 'earthquakes',
    title: 'USGS earthquakes, past day',
    description: 'Earthquakes from the USGS all-day GeoJSON feed, one point per event.',
    license: 'other',
    licenseHref: 'https://www.usa.gov/government-copyright',
    attribution: 'U.S. Geological Survey',
    producer: 'U.S. Geological Survey',
    producerUrl: 'https://earthquake.usgs.gov/',
    emptyColumns: ['id', 't', 'basis', 'mag', 'place', 'depthKm', 'kind', 'url', ...citeCols],
    load: loadEarthquakes,
  },
  {
    id: 'fires',
    title: 'FIRMS active fire detections, USA',
    description: 'NASA FIRMS VIIRS and MODIS fire detections for the USA, contiguous and Hawaii, past 24 hours.',
    license: 'other',
    licenseHref: 'https://firms.modaps.eosdis.nasa.gov/',
    attribution: 'NASA FIRMS',
    producer: 'NASA FIRMS',
    producerUrl: 'https://firms.modaps.eosdis.nasa.gov/',
    emptyColumns: ['id', 't', 'basis', 'satellite', 'frpMw', 'confidence', 'dayNight', ...citeCols],
    load: loadFires,
  },
  {
    id: 'alerts-active',
    title: 'NWS active alerts',
    description: 'Active National Weather Service alerts. Polygon alerts keep their shape; zone alerts use the NWS forecast or county zone geometry.',
    license: 'other',
    licenseHref: 'https://www.usa.gov/government-copyright',
    attribution: 'NOAA National Weather Service',
    producer: 'NOAA National Weather Service',
    producerUrl: 'https://www.weather.gov/',
    emptyColumns: ['id', 't', 'basis', 'event', 'headline', 'area', 'severity', ...citeCols],
    load: loadAlerts,
  },
  {
    id: 'airnow-monitors',
    title: 'AirNow monitors, CONUS',
    description: 'AirNow monitoring sites in the contiguous United States with the latest hourly readings.',
    license: 'other',
    licenseHref: 'https://www.usa.gov/government-copyright',
    attribution: 'EPA AirNow',
    producer: 'EPA AirNow',
    producerUrl: 'https://www.airnow.gov/',
    emptyColumns: ['id', 't', 'basis', 'name', 'agency', 'readings', ...citeCols],
    load: loadAirNow,
  },
  {
    id: 'radiation',
    title: 'Safecast radiation readings, past 14 days',
    description: 'Latest Safecast measurement per device from the past 14 days.',
    license: 'CC0-1.0',
    licenseHref: 'https://creativecommons.org/publicdomain/zero/1.0/',
    attribution: 'Safecast',
    producer: 'Safecast',
    producerUrl: 'https://safecast.org/',
    emptyColumns: ['id', 't', 'basis', 'value', 'unit', ...citeCols],
    load: loadRadiation,
  },
  {
    id: 'water-gauges',
    title: 'USGS water gauges, CONUS',
    description: 'USGS continuous water readings in the contiguous United States. USGS_API_KEY is optional and raises the request limit.',
    license: 'other',
    licenseHref: 'https://www.usa.gov/government-copyright',
    attribution: 'U.S. Geological Survey',
    producer: 'U.S. Geological Survey',
    producerUrl: 'https://waterdata.usgs.gov/',
    emptyColumns: ['id', 't', 'basis', 'name', 'siteType', 'readings', ...citeCols],
    optionalEnv: ['USGS_API_KEY'],
    load: loadWater,
  },
];

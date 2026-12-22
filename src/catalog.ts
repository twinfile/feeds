import { z } from 'zod';
import { CATALOG_RAW } from './catalog-data.js';
import { FeedError } from './error.js';
import type { Citation } from './types/record.js';

const citationSchema = z.object({
  provider: z.string().min(1),
  license: z.string().min(1),
  attribution: z.string().min(1),
  url: z.string().url(),
});

const catalogValue = z.union([
  z.string().min(1),
  z.number(),
  z.array(z.string().min(1)).min(1),
  z.record(z.string(), z.union([
    z.string().min(1),
    z.number(),
    z.record(z.string(), z.union([z.string().min(1), z.number()])),
  ])),
]);

const sourceSchema = z.object({
  citation: citationSchema,
}).catchall(catalogValue);

const catalogSchema = z.record(z.string(), sourceSchema);

type CatalogRaw = typeof CATALOG_RAW;
type GbfsSystem = { info: string; status: string; page?: string };
type GtfsAgency = { zip: string; vehicles?: string; tripUpdates?: string; page?: string };

/** YAML catalog with named lookup maps kept as records for runtime ids. */
export type SourceCatalog = Omit<CatalogRaw, 'gbfs' | 'gtfs'> & {
  gbfs: Omit<CatalogRaw['gbfs'], 'systems'> & { systems: Record<string, GbfsSystem> };
  gtfs: Omit<CatalogRaw['gtfs'], 'agencies'> & { agencies: Record<string, GtfsAgency> };
};

function loadCatalog(): SourceCatalog {
  const parsed = catalogSchema.safeParse(CATALOG_RAW);
  if (!parsed.success) throw new FeedError('data/sources.yml is missing or invalid', 'catalog');
  return CATALOG_RAW as SourceCatalog;
}

export const SOURCES: SourceCatalog = loadCatalog();

export const CITATIONS = {
  openMeteo: SOURCES['open-meteo'].citation,
  nws: SOURCES.nws.citation,
  metar: SOURCES.metar.citation,
  usgs: SOURCES.usgs.citation,
  firms: SOURCES.firms.citation,
  swpc: SOURCES.swpc.citation,
  nager: SOURCES.nager.citation,
  safecast: SOURCES.safecast.citation,
  safecastAir: SOURCES.safecastAir.citation,
  airnote: SOURCES.airnote.citation,
  coops: SOURCES.coops.citation,
  acis: SOURCES.acis.citation,
  airnow: SOURCES.airnow.citation,
  iem: SOURCES.iem.citation,
  nwps: SOURCES.nwps.citation,
  usgsWater: SOURCES.usgsWater.citation,
  gbfs: SOURCES.gbfs.citation,
  gtfsRt: SOURCES.gtfsRt.citation,
  gtfs: SOURCES.gtfs.citation,
  adsbFi: SOURCES.adsbFi.citation,
  adsbLol: SOURCES.adsbLol.citation,
  openwaters: SOURCES.openwaters.citation,
  aishub: SOURCES.aishub.citation,
  aisstream: SOURCES.aisstream.citation,
  inaturalist: SOURCES.inaturalist.citation,
  ebird: SOURCES.ebird.citation,
  celestrak: SOURCES.celestrak.citation,
  jpl: SOURCES.jpl.citation,
  ndbc: SOURCES.ndbc.citation,
  neracoos: SOURCES.neracoos.citation,
  arcgis: SOURCES.arcgis.citation,
  caltrans: SOURCES.caltrans.citation,
  cencoos: SOURCES.cencoos.citation,
  caBeaches: SOURCES.caBeaches.citation,
  ourAirports: SOURCES.ourAirports.citation,
  vrs: SOURCES.vrs.citation,
  launchLibrary: SOURCES.launchLibrary.citation,
  ipaws: SOURCES.ipaws.citation,
  census: SOURCES.census.citation,
  lodes: SOURCES.lodes.citation,
  irs: SOURCES.irs.citation,
  cdcSvi: SOURCES.cdcSvi.citation,
  smartHubs: SOURCES.smartHubs.citation,
  ripeAtlas: SOURCES.ripeAtlas.citation,
  ioda: SOURCES.ioda.citation,
  cloudflareRadar: SOURCES.cloudflareRadar.citation,
  ripeStat: SOURCES.ripeStat.citation,
  tfl: SOURCES.tfl.citation,
  metoffice: SOURCES.metoffice.citation,
  eaFlood: SOURCES.eaFlood.citation,
  uaeHolidays: SOURCES.uaeHolidays.citation,
  indiaHolidays: SOURCES.indiaHolidays.citation,
} as const satisfies Record<string, Citation>;

/** Named catalog row. New YAML sources are available without a schema edit. */
export function sourceRow(id: string): Record<string, unknown> {
  const row = (SOURCES as Record<string, Record<string, unknown>>)[id];
  if (!row) throw new FeedError(`unknown source ${id}`, 'catalog');
  return row;
}

/** String field on a catalog source, such as a FeatureServer query URL. */
export function sourceField(id: string, field: string): string {
  const value = sourceRow(id)[field];
  if (typeof value !== 'string' || !value) throw new FeedError(`source ${id} has no ${field}`, 'catalog');
  return value;
}

/** Fill `{name}` placeholders. Path values keep slashes; query values are encoded. */
export function fill(template: string, vars: Record<string, string | number>, encode = true): string {
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, key: string) => {
    const value = vars[key];
    if (value === undefined) throw new FeedError(`missing source placeholder ${key}`, 'catalog');
    const text = String(value);
    return encode ? encodeURIComponent(text) : text;
  });
}

export function withQuery(base: string, params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `${base}?${query}` : base;
}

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

const catalogSchema = z.object({
  'open-meteo': z.object({
    citation: citationSchema,
    forecast: z.string().url(),
    archive: z.string().url(),
    air: z.string().url(),
  }),
  nws: z.object({
    citation: citationSchema,
    observation: z.string().min(1),
    alerts: z.string().url(),
  }),
  metar: z.object({
    citation: citationSchema,
    observation: z.string().url(),
  }),
  usgs: z.object({
    citation: citationSchema,
    fdsn: z.string().url(),
    feed: z.string().min(1),
    significantWeek: z.string().min(1),
  }),
  firms: z.object({
    citation: citationSchema,
    usa: z.array(z.string().url()).min(1),
  }),
  swpc: z.object({
    citation: citationSchema,
    base: z.string().url(),
    kpForecast: z.string().min(1),
    aurora: z.string().min(1),
    flares: z.string().min(1),
    solarWind: z.string().min(1),
    magneticField: z.string().min(1),
    scales: z.string().min(1),
  }),
  nager: z.object({
    citation: citationSchema,
    countries: z.string().url(),
    holidays: z.string().min(1),
  }),
  safecast: z.object({
    citation: citationSchema,
    measurements: z.string().url(),
  }),
  coops: z.object({
    citation: citationSchema,
    waterLevel: z.string().url(),
    stations: z.string().url(),
  }),
  acis: z.object({
    citation: citationSchema,
    station: z.string().url(),
  }),
  airnow: z.object({
    citation: citationSchema,
    today: z.string().url(),
  }),
  iem: z.object({
    citation: citationSchema,
    radarMeta: z.string().url(),
    radarTiles: z.string().min(1),
    radarWms: z.string().url(),
    lsr: z.string().url(),
  }),
  nwps: z.object({
    citation: citationSchema,
    gauge: z.string().min(1),
    gauges: z.string().url(),
  }),
  usgsWater: z.object({
    citation: citationSchema,
    latest: z.string().url(),
    locations: z.string().url(),
  }),
  gbfs: z.object({
    citation: citationSchema,
  }),
});

export type SourceCatalog = z.infer<typeof catalogSchema>;

function loadCatalog(): SourceCatalog {
  const parsed = catalogSchema.safeParse(CATALOG_RAW);
  if (!parsed.success) throw new FeedError('data/sources.yml is missing or invalid', 'catalog');
  return parsed.data;
}

export const SOURCES = loadCatalog();

export const CITATIONS = {
  openMeteo: SOURCES['open-meteo'].citation,
  nws: SOURCES.nws.citation,
  metar: SOURCES.metar.citation,
  usgs: SOURCES.usgs.citation,
  firms: SOURCES.firms.citation,
  swpc: SOURCES.swpc.citation,
  nager: SOURCES.nager.citation,
  safecast: SOURCES.safecast.citation,
  coops: SOURCES.coops.citation,
  acis: SOURCES.acis.citation,
  airnow: SOURCES.airnow.citation,
  iem: SOURCES.iem.citation,
  nwps: SOURCES.nwps.citation,
  usgsWater: SOURCES.usgsWater.citation,
  gbfs: SOURCES.gbfs.citation,
} as const satisfies Record<string, Citation>;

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

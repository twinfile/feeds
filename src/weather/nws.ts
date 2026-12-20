import { z } from 'zod';
import { fill, SOURCES } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson } from '../http.js';
import { num, ts } from '../parse.js';
import type { FeedIo } from '../types/record.js';
import type { WeatherCondition } from '../types/weather.js';
import { OKTA, type StationObs } from './obs.js';

const quantity = z.object({
  value: z.number().nullable().optional(),
  unitCode: z.string().optional(),
}).passthrough();

const nwsObsSchema = z.object({
  properties: z.object({
    timestamp: z.string().optional(),
    textDescription: z.string().nullable().optional(),
    temperature: quantity.optional(),
    dewpoint: quantity.optional(),
    relativeHumidity: quantity.optional(),
    windSpeed: quantity.optional(),
    windDirection: quantity.optional(),
    windGust: quantity.optional(),
    seaLevelPressure: quantity.optional(),
    barometricPressure: quantity.optional(),
    visibility: quantity.optional(),
    windChill: quantity.optional(),
    heatIndex: quantity.optional(),
    presentWeather: z.array(z.object({
      weather: z.string().nullable().optional(),
      modifier: z.string().nullable().optional(),
    }).passthrough()).nullable().optional(),
    cloudLayers: z.array(z.object({
      amount: z.string().optional(),
      base: z.object({ value: z.number().nullable().optional() }).passthrough().optional(),
    }).passthrough()).nullable().optional(),
  }).passthrough(),
}).passthrough();

const id = (x: number) => x;
const speed: Record<string, (x: number) => number> = { 'km_h-1': (x) => x / 3.6, 'm_s-1': id };
const pa: Record<string, (x: number) => number> = { Pa: (x) => x / 100 };

function val(q: z.infer<typeof quantity> | undefined, scale: Record<string, (x: number) => number>): number | undefined {
  const v = num(q?.value ?? undefined);
  if (v === undefined || !q?.unitCode) return undefined;
  const f = scale[q.unitCode.replace('wmoUnit:', '')];
  return f ? f(v) : undefined;
}

function wxFromPhenomena(phenomena: { weather?: string | null; modifier?: string | null }[]): WeatherCondition | undefined {
  const has = (re: RegExp) => phenomena.some((w) => re.test(String(w.weather ?? '')) && w.modifier !== 'vicinity');
  if (has(/thunder/)) return 'thunder';
  if (has(/ice_pellets|freezing|sleet|hail|snow_pellets/)
    || phenomena.some((w) => w.modifier === 'freezing' && /rain|drizzle/.test(String(w.weather ?? '')))
    || (has(/rain/) && has(/snow/))) return 'sleet';
  if (has(/snow/)) return 'snow';
  if (has(/rain|drizzle/)) return 'rain';
  if (has(/fog/)) return 'fog';
  return undefined;
}

export function parseNwsObservation(raw: unknown): StationObs | undefined {
  const parsed = nwsObsSchema.safeParse(raw);
  if (!parsed.success) return undefined;
  const p = parsed.data.properties;
  const t = ts(p.timestamp);
  if (!t) return undefined;
  const phenomena = p.presentWeather ?? [];
  return {
    t,
    from: 'nws',
    tempC: val(p.temperature, { degC: id }),
    dewC: val(p.dewpoint, { degC: id }),
    humidity: val(p.relativeHumidity, { percent: id }),
    windMps: val(p.windSpeed, speed),
    windDir: val(p.windDirection, { 'degree_(angle)': id }),
    gustMps: val(p.windGust, speed),
    pressureHpa: val(p.seaLevelPressure, pa) ?? val(p.barometricPressure, pa),
    visibilityM: val(p.visibility, { m: id }),
    feelsC: val(p.windChill, { degC: id }) ?? val(p.heatIndex, { degC: id }),
    text: p.textDescription || undefined,
    wx: wxFromPhenomena(phenomena),
    layers: (p.cloudLayers ?? []).map((l) => ({ amount: OKTA[l.amount ?? ''] ?? 0, baseM: num(l.base?.value ?? undefined) })),
  };
}

export async function fetchNwsObservation(station: string, io: FeedIo = {}): Promise<StationObs | undefined> {
  const id = station.trim().toUpperCase();
  if (!/^[A-Z0-9]{3,5}$/.test(id)) throw new FeedError(`invalid station ${station}`, 'nws');
  const raw = await getJson(fill(SOURCES.nws.observation, { station: id }), io, { accept: 'application/geo+json' });
  return parseNwsObservation(raw);
}

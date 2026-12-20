import { z } from 'zod';
import { SOURCES, withQuery } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson } from '../http.js';
import type { FeedIo, Point } from '../types/record.js';

const currentSchema = z.object({
  current: z.object({
    time: z.union([z.string(), z.number()]).optional(),
    interval: z.number().optional(),
    temperature_2m: z.number().nullable().optional(),
    apparent_temperature: z.number().nullable().optional(),
    dew_point_2m: z.number().nullable().optional(),
    relative_humidity_2m: z.number().nullable().optional(),
    wind_speed_10m: z.number().nullable().optional(),
    wind_direction_10m: z.number().nullable().optional(),
    wind_gusts_10m: z.number().nullable().optional(),
    pressure_msl: z.number().nullable().optional(),
    visibility: z.number().nullable().optional(),
    cloud_cover: z.number().nullable().optional(),
    cloud_cover_low: z.number().nullable().optional(),
    cloud_cover_mid: z.number().nullable().optional(),
    cloud_cover_high: z.number().nullable().optional(),
    precipitation: z.number().nullable().optional(),
    rain: z.number().nullable().optional(),
    snowfall: z.number().nullable().optional(),
    snow_depth: z.number().nullable().optional(),
    weather_code: z.number().nullable().optional(),
    is_day: z.number().nullable().optional(),
  }).passthrough().optional(),
}).passthrough();

const forecastSchema = z.object({
  hourly: z.object({
    time: z.array(z.number()),
    temperature_2m: z.array(z.number().nullable()),
    cloud_cover: z.array(z.number().nullable()),
    precipitation: z.array(z.number().nullable()),
    snowfall: z.array(z.number().nullable()),
    wind_speed_10m: z.array(z.number().nullable()),
    wind_direction_10m: z.array(z.number().nullable()),
    weather_code: z.array(z.number().nullable()),
    precipitation_probability: z.array(z.number().nullable()),
  }).passthrough(),
  daily: z.object({
    time: z.array(z.number()),
    temperature_2m_max: z.array(z.number().nullable()),
    temperature_2m_min: z.array(z.number().nullable()),
    precipitation_sum: z.array(z.number().nullable()),
    snowfall_sum: z.array(z.number().nullable()),
  }).passthrough(),
}).passthrough();

export type OpenMeteoCurrent = NonNullable<z.infer<typeof currentSchema>['current']>;
export type OpenMeteoForecast = z.infer<typeof forecastSchema>;

function forecastUrl(at: Point, tz: string, extra: string): string {
  return `${withQuery(SOURCES['open-meteo'].forecast, {
    latitude: at.lat,
    longitude: at.lon,
    wind_speed_unit: 'ms',
    timeformat: 'unixtime',
    timezone: tz,
  })}${extra}`;
}

export async function fetchOpenMeteoCurrent(at: Point, tz: string, io: FeedIo = {}): Promise<OpenMeteoCurrent> {
  const raw = await getJson(forecastUrl(at, tz, '&current=temperature_2m,apparent_temperature,dew_point_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl,visibility,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,precipitation,rain,snowfall,snow_depth,weather_code,is_day'), io);
  const parsed = currentSchema.safeParse(raw);
  if (!parsed.success || !parsed.data.current) throw new FeedError('Open-Meteo current weather missing', 'open-meteo');
  return parsed.data.current;
}

export interface OpenMeteoDailySeries {
  time: string[];
  temperature_2m_max?: (number | null)[];
  temperature_2m_min?: (number | null)[];
  temperature_2m_mean?: (number | null)[];
  precipitation_sum?: (number | null)[];
}

export interface OpenMeteoSeriesQuery extends FeedIo {
  at: Point;
  tz?: string;
  resolution?: 'hourly' | 'daily';
  fields?: string[];
  startDate?: string;
  endDate?: string;
  historical?: boolean;
}

const DEFAULT_DAILY_FIELDS = ['temperature_2m_max', 'temperature_2m_min', 'temperature_2m_mean', 'precipitation_sum', 'precipitation_probability_max', 'weather_code'];
const DEFAULT_HOURLY_FIELDS = ['temperature_2m', 'relative_humidity_2m', 'wind_speed_10m', 'precipitation', 'weather_code'];
const ARCHIVE_DAILY_FIELDS = ['temperature_2m_max', 'temperature_2m_min', 'temperature_2m_mean', 'precipitation_sum'];

/** Forecast or archive timeseries for ingest jobs that keep Open-Meteo field names. */
export async function fetchOpenMeteoSeries(query: OpenMeteoSeriesQuery): Promise<Record<string, unknown>> {
  const resolution = query.resolution ?? 'daily';
  const historical = query.historical ?? Boolean(query.startDate);
  const base = historical ? SOURCES['open-meteo'].archive : SOURCES['open-meteo'].forecast;
  const fields = query.fields ?? (resolution === 'daily' ? DEFAULT_DAILY_FIELDS : DEFAULT_HOURLY_FIELDS);
  const params = new URLSearchParams({
    latitude: String(query.at.lat),
    longitude: String(query.at.lon),
    timezone: query.tz ?? 'auto',
  });
  params.set(resolution, fields.join(','));
  if (query.startDate) params.set('start_date', query.startDate.slice(0, 10));
  if (query.endDate) params.set('end_date', query.endDate.slice(0, 10));
  const raw = await getJson(`${base}?${params}`, query);
  if (!raw || typeof raw !== 'object') throw new FeedError('Open-Meteo series missing', 'open-meteo');
  return raw as Record<string, unknown>;
}

export async function fetchOpenMeteoDailyArchive(query: { at: Point; startDate: string; endDate: string } & FeedIo): Promise<OpenMeteoDailySeries> {
  const raw = await fetchOpenMeteoSeries({
    ...query,
    tz: 'UTC',
    resolution: 'daily',
    fields: [...ARCHIVE_DAILY_FIELDS],
    historical: true,
  });
  const daily = raw.daily;
  if (!daily || typeof daily !== 'object') return { time: [] };
  return daily as OpenMeteoDailySeries;
}

export interface OpenMeteoForecastWindow {
  forecastDays?: number;
  pastDays?: number;
}

export async function fetchOpenMeteoForecast(at: Point, tz: string, io: FeedIo = {}, window: OpenMeteoForecastWindow = {}): Promise<OpenMeteoForecast> {
  const forecastDays = window.forecastDays ?? 4;
  const past = window.pastDays && window.pastDays > 0 ? `&past_days=${window.pastDays}` : '';
  const raw = await getJson(forecastUrl(at, tz, `&forecast_days=${forecastDays}${past}&hourly=temperature_2m,cloud_cover,precipitation,snowfall,wind_speed_10m,wind_direction_10m,weather_code,precipitation_probability&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum`), io);
  const parsed = forecastSchema.safeParse(raw);
  if (!parsed.success) throw new FeedError('Open-Meteo forecast missing hourly or daily series', 'open-meteo');
  return parsed.data;
}

import { z } from 'zod';
import { CITATIONS, SOURCES, withQuery } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson, nowOf } from '../http.js';
import { compact, num, ts } from '../parse.js';
import type { FeedIo, Point } from '../types/record.js';
import type { AirHour, AirQuality } from '../types/air.js';

const schema = z.object({
  current: z.object({
    time: z.union([z.string(), z.number()]).optional(),
    us_aqi: z.number().nullable().optional(),
    pm2_5: z.number().nullable().optional(),
    pm10: z.number().nullable().optional(),
    ozone: z.number().nullable().optional(),
    nitrogen_dioxide: z.number().nullable().optional(),
    aerosol_optical_depth: z.number().nullable().optional(),
    dust: z.number().nullable().optional(),
    uv_index: z.number().nullable().optional(),
    uv_index_clear_sky: z.number().nullable().optional(),
  }).passthrough().optional(),
  hourly: z.object({
    time: z.array(z.union([z.string(), z.number()])).optional(),
    us_aqi: z.array(z.number().nullable()).optional(),
    pm2_5: z.array(z.number().nullable()).optional(),
    uv_index: z.array(z.number().nullable()).optional(),
  }).passthrough().optional(),
}).passthrough();

function uvMax(values: (number | null)[] | undefined): number | undefined {
  const nums = (values ?? []).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  return nums.length ? Math.max(...nums) : undefined;
}

function airHours(hourly: z.infer<typeof schema>['hourly']): AirHour[] {
  const times = hourly?.time ?? [];
  const out: AirHour[] = [];
  for (let i = 0; i < times.length; i++) {
    const t = ts(times[i]);
    if (!t) continue;
    out.push(compact({
      t,
      aqi: num(hourly?.us_aqi?.[i] ?? undefined),
      pm25: num(hourly?.pm2_5?.[i] ?? undefined),
      uv: num(hourly?.uv_index?.[i] ?? undefined),
    }));
  }
  return out;
}

export interface AirQualityQuery extends FeedIo {
  at: Point;
  tz?: string;
}

export async function airQuality(query: AirQualityQuery): Promise<AirQuality> {
  const tz = query.tz ?? 'UTC';
  const url = withQuery(SOURCES['open-meteo'].air, {
    latitude: query.at.lat,
    longitude: query.at.lon,
    timeformat: 'unixtime',
    current: 'us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,carbon_monoxide,aerosol_optical_depth,dust,uv_index,uv_index_clear_sky',
    hourly: 'us_aqi,pm2_5,uv_index',
    past_days: 1,
    forecast_days: 1,
    timezone: tz,
  });
  const parsed = schema.safeParse(await getJson(url, query));
  const current = parsed.success ? parsed.data.current : undefined;
  const t = ts(current?.time);
  if (!current || !t) throw new FeedError('Open-Meteo air quality missing', 'open-meteo');
  const hourly = airHours(parsed.success ? parsed.data.hourly : undefined);
  const now = nowOf(query);
  const todayUv = hourly.filter((row) => row.t >= now - 12 * 3600e3 && row.t <= now + 12 * 3600e3).map((row) => row.uv);
  return compact({
    id: `open-meteo:air:${query.at.lat.toFixed(4)},${query.at.lon.toFixed(4)}`,
    t,
    basis: 'estimated',
    citation: CITATIONS.openMeteo,
    at: query.at,
    aqi: num(current.us_aqi ?? undefined),
    pm25: num(current.pm2_5 ?? undefined),
    pm10: num(current.pm10 ?? undefined),
    ozone: num(current.ozone ?? undefined),
    no2: num(current.nitrogen_dioxide ?? undefined),
    dust: num(current.dust ?? undefined),
    aod: num(current.aerosol_optical_depth ?? undefined),
    uv: num(current.uv_index ?? undefined),
    uvClearSky: num(current.uv_index_clear_sky ?? undefined),
    uvMaxToday: todayUv.some((v) => v != null) ? uvMax(todayUv.map((v) => v ?? null)) : uvMax(parsed.success ? parsed.data.hourly?.uv_index : undefined),
    hourly: hourly.length ? hourly : undefined,
  });
}

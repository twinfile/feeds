import { CITATIONS } from '../catalog.js';
import { FeedError } from '../error.js';
import { nowOf } from '../http.js';
import { compact, num, round } from '../parse.js';
import type { FeedIo, Point } from '../types/record.js';
import type { WeatherDay, WeatherForecast, WeatherHour } from '../types/weather.js';
import { fetchOpenMeteoForecast } from './open-meteo.js';
import { fromWmo } from './wmo.js';

export interface WeatherForecastQuery extends FeedIo {
  at: Point;
  tz?: string;
  hours?: number;
  pastDays?: number;
  forecastDays?: number;
}

function localDate(t: number, tz: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(t));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export async function weatherForecast(query: WeatherForecastQuery): Promise<WeatherForecast> {
  const tz = query.tz ?? 'UTC';
  const hoursWanted = query.hours ?? 48;
  const now = nowOf(query);
  const data = await fetchOpenMeteoForecast(query.at, tz, query, { forecastDays: query.forecastDays, pastDays: query.pastDays });
  const hourly: WeatherHour[] = [];
  for (let i = 0; i < data.hourly.time.length && hourly.length < hoursWanted; i++) {
    const t = data.hourly.time[i]! * 1000;
    if (t < now - 3600e3) continue;
    const cloud = (data.hourly.cloud_cover[i] ?? 0) / 100;
    const snow = data.hourly.snowfall[i];
    hourly.push(compact({
      t,
      tempC: num(data.hourly.temperature_2m[i] ?? undefined),
      cloud,
      precipMmH: num(data.hourly.precipitation[i] ?? undefined),
      snowMmH: snow == null ? undefined : snow * 10,
      windMps: num(data.hourly.wind_speed_10m[i] ?? undefined),
      windDir: num(data.hourly.wind_direction_10m[i] ?? undefined),
      wx: fromWmo(data.hourly.weather_code[i] ?? 0, cloud),
      pop: data.hourly.precipitation_probability[i] == null ? undefined : data.hourly.precipitation_probability[i]! / 100,
    }));
  }
  if (!hourly.length) throw new FeedError('forecast has no future hours', 'open-meteo');
  const daily: WeatherDay[] = [];
  for (let i = 0; i < data.daily.time.length; i++) {
    const snow = data.daily.snowfall_sum[i];
    daily.push(compact({
      date: localDate(data.daily.time[i]! * 1000 + 6 * 3600e3, tz),
      minC: num(data.daily.temperature_2m_min[i] ?? undefined),
      maxC: num(data.daily.temperature_2m_max[i] ?? undefined),
      precipMm: num(data.daily.precipitation_sum[i] ?? undefined),
      snowMm: snow == null ? undefined : round(snow * 10),
    }));
  }
  return {
    id: `open-meteo:forecast:${query.at.lat.toFixed(4)},${query.at.lon.toFixed(4)}`,
    t: now,
    basis: 'estimated',
    citation: CITATIONS.openMeteo,
    at: query.at,
    hourly,
    daily,
  };
}

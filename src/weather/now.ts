import { CITATIONS } from '../catalog.js';
import { FeedError } from '../error.js';
import { isBrowserRuntime, nowOf } from '../http.js';
import { compact, num, round, ts } from '../parse.js';
import type { Citation, FeedIo, Point } from '../types/record.js';
import type { WeatherNow } from '../types/weather.js';
import { fetchMetar } from './metar.js';
import { fetchNwsObservation } from './nws.js';
import { fetchOpenMeteoCurrent, type OpenMeteoCurrent } from './open-meteo.js';
import { feelsLike, relativeHumidity, type StationObs } from './obs.js';
import { CONDITION_WORDS, fromWmo } from './wmo.js';

export interface WeatherNowQuery extends FeedIo {
  at: Point;
  tz?: string;
  /** ICAO or NWS station id. When set, NWS and METAR blend with Open-Meteo. METAR is skipped in the browser because AWC does not send CORS headers. */
  station?: string;
  maxAgeMs?: number;
}

const pct = (v: unknown) => (num(v) === undefined ? undefined : (v as number) / 100);

function cloudBand(obs: StationObs, lo: number, hi: number): number | undefined {
  const layers = obs.layers.filter((x) => x.baseM !== undefined && x.baseM >= lo && x.baseM < hi);
  return layers.length ? Math.max(...layers.map((x) => x.amount)) : undefined;
}

function fromOpenMeteo(at: Point, current: OpenMeteoCurrent): WeatherNow {
  const t = ts(current.time);
  if (!t) throw new FeedError('Open-Meteo current time missing', 'open-meteo');
  const per = 3600 / (current.interval || 900);
  const cloud = pct(current.cloud_cover) ?? 0;
  const wx = fromWmo(num(current.weather_code) ?? 0, cloud);
  const sn = num(current.snowfall ?? undefined);
  return compact({
    id: `open-meteo:now:${at.lat.toFixed(4)},${at.lon.toFixed(4)}`,
    t,
    basis: 'estimated',
    citation: CITATIONS.openMeteo,
    citations: [CITATIONS.openMeteo],
    at,
    tempC: round(num(current.temperature_2m ?? undefined)),
    feelsC: round(num(current.apparent_temperature ?? undefined)),
    dewC: round(num(current.dew_point_2m ?? undefined)),
    humidity: round(num(current.relative_humidity_2m ?? undefined), 0),
    windMps: round(num(current.wind_speed_10m ?? undefined)),
    windDir: round(num(current.wind_direction_10m ?? undefined), 0),
    gustMps: round(num(current.wind_gusts_10m ?? undefined)),
    pressureHpa: round(num(current.pressure_msl ?? undefined)),
    visibilityM: round(num(current.visibility ?? undefined), 0),
    cloud: round(cloud, 2),
    cloudLow: round(pct(current.cloud_cover_low), 2),
    cloudMid: round(pct(current.cloud_cover_mid), 2),
    cloudHigh: round(pct(current.cloud_cover_high), 2),
    precipMmH: round(num(current.precipitation ?? undefined) === undefined ? undefined : (current.precipitation as number) * per, 2),
    rainMmH: round(num(current.rain ?? undefined) === undefined ? undefined : (current.rain as number) * per, 2),
    snowMmH: round(sn === undefined ? undefined : sn * 10 * per, 2),
    snowDepthM: round(num(current.snow_depth ?? undefined), 3),
    text: CONDITION_WORDS[wx],
    isDay: current.is_day === 1,
    wx,
  });
}

function merge(at: Point, obs: StationObs, om: OpenMeteoCurrent | undefined, citations: Citation[]): WeatherNow {
  const per = om ? 3600 / (om.interval || 900) : 0;
  const sky = obs.layers.length > 0;
  const low = cloudBand(obs, 0, 2000) ?? (sky ? 0 : pct(om?.cloud_cover_low));
  const mid = cloudBand(obs, 2000, 6000) ?? pct(om?.cloud_cover_mid);
  const high = cloudBand(obs, 6000, 20_000) ?? pct(om?.cloud_cover_high);
  const cloud = sky ? Math.max(...obs.layers.map((l) => l.amount), mid ?? 0, high ?? 0) : pct(om?.cloud_cover);
  const sn = num(om?.snowfall ?? undefined), depth = num(om?.snow_depth ?? undefined);
  const wx = obs.wx ?? (om ? fromWmo(num(om.weather_code) ?? 0, cloud ?? 0) : (cloud ?? 0) >= 0.5 ? 'cloudy' : 'clear');
  const stationCite = obs.from === 'nws' ? CITATIONS.nws : CITATIONS.metar;
  return compact({
    id: `${obs.from}:now:${at.lat.toFixed(4)},${at.lon.toFixed(4)}`,
    t: obs.t,
    basis: 'observed',
    citation: stationCite,
    citations,
    at,
    tempC: round(obs.tempC ?? num(om?.temperature_2m ?? undefined)),
    feelsC: round(feelsLike(obs) ?? num(om?.apparent_temperature ?? undefined)),
    dewC: round(obs.dewC ?? num(om?.dew_point_2m ?? undefined)),
    humidity: round(obs.humidity ?? relativeHumidity(obs.tempC, obs.dewC) ?? num(om?.relative_humidity_2m ?? undefined), 0),
    windMps: round(obs.windMps ?? num(om?.wind_speed_10m ?? undefined)),
    windDir: round(obs.windDir ?? num(om?.wind_direction_10m ?? undefined), 0),
    gustMps: round(obs.gustMps !== undefined ? obs.gustMps : num(om?.wind_gusts_10m ?? undefined)),
    pressureHpa: round(obs.pressureHpa ?? num(om?.pressure_msl ?? undefined)),
    visibilityM: round(obs.visibilityM ?? num(om?.visibility ?? undefined), 0),
    cloud: round(cloud, 2),
    cloudLow: round(low, 2),
    cloudMid: round(mid, 2),
    cloudHigh: round(high, 2),
    precipMmH: round(num(om?.precipitation ?? undefined) === undefined ? undefined : (om!.precipitation as number) * per, 2),
    rainMmH: round(num(om?.rain ?? undefined) === undefined ? undefined : (om!.rain as number) * per, 2),
    snowMmH: round(sn === undefined ? undefined : sn * 10 * per, 2),
    snowDepthM: round(depth, 3),
    text: obs.text,
    isDay: om ? om.is_day === 1 : undefined,
    wx,
  });
}

/** Current weather at a point. Station observations win when they are fresh. */
export async function weatherNow(query: WeatherNowQuery): Promise<WeatherNow> {
  const io: FeedIo = query;
  const tz = query.tz ?? 'UTC';
  const maxAge = query.maxAgeMs ?? 100 * 60e3;
  const now = nowOf(io);
  const station = query.station?.trim();
  const [nws, metar, om] = await Promise.allSettled([
    station ? fetchNwsObservation(station, io) : Promise.resolve(undefined),
    station && !isBrowserRuntime() ? fetchMetar(station, io) : Promise.resolve(undefined),
    fetchOpenMeteoCurrent(query.at, tz, io),
  ]);
  const obsList = [
    nws.status === 'fulfilled' ? nws.value : undefined,
    metar.status === 'fulfilled' ? metar.value : undefined,
  ].filter((o): o is StationObs => !!o && now - o.t < maxAge).sort((a, b) => b.t - a.t);
  const current = om.status === 'fulfilled' ? om.value : undefined;
  const obs = obsList[0];
  if (!obs && !current) {
    const reason = om.status === 'rejected' ? om.reason : nws.status === 'rejected' ? nws.reason : metar.status === 'rejected' ? metar.reason : undefined;
    throw reason instanceof Error ? reason : new FeedError('no current weather from any source', 'weather');
  }
  if (!obs) return fromOpenMeteo(query.at, current!);
  const citations: Citation[] = [obs.from === 'nws' ? CITATIONS.nws : CITATIONS.metar];
  if (current) citations.push(CITATIONS.openMeteo);
  if (obsList[1]) citations.push(obsList[1].from === 'nws' ? CITATIONS.nws : CITATIONS.metar);
  return merge(query.at, obs, current, citations);
}

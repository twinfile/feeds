import { z } from 'zod';
import { CITATIONS, SOURCES, withQuery } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson, nowOf } from '../http.js';
import { compact, round, ts } from '../parse.js';
import type { FeedIo } from '../types/record.js';
import type {
  HarborCurrent, HarborCurrentSample, HarborWind, HarborWindSample, Tide, TideDatums, TideFloodLevels, TideHighLow, TidePredictions, TideSample, WaterTemperature, WaterTempSample,
} from '../types/water.js';

const FT = 0.3048;
const schema = z.object({
  data: z.array(z.object({
    t: z.string(),
    v: z.string(),
  }).passthrough()).optional(),
}).passthrough();

export interface TideQuery extends FeedIo {
  station: string | number;
}

export interface TideStationQuery extends FeedIo {
  station: string | number;
}

export interface TidePredictionsQuery extends FeedIo {
  station: string | number;
  datum?: string;
  hours?: number;
  intervalMin?: number;
}

export interface TideLevelQuery extends FeedIo {
  station: string | number;
  datum?: string;
  rangeHours?: number;
}

function stamp(v: string): number | undefined {
  return ts(v);
}

function coopsUrl(params: Record<string, string | number | undefined>): string {
  return withQuery(SOURCES.coops.waterLevel, {
    units: 'metric',
    time_zone: 'gmt',
    format: 'json',
    application: 'twinfile-feeds',
    ...params,
  });
}

function ymd(t: number): string {
  return new Date(t).toISOString().slice(0, 10).replace(/-/g, '');
}

export async function tide(query: TideQuery): Promise<Tide> {
  const rec = await tideLevel({ ...query, datum: 'MSL', rangeHours: 2 });
  const last = rec.samples.at(-1);
  if (!last) throw new FeedError('no water level', 'noaa-coops');
  const before = [...rec.samples].reverse().find((row) => last.t - row.t >= 30 * 60e3);
  const rate = before ? (last.levelM - before.levelM) / ((last.t - before.t) / 3600e3) : 0;
  const trend = Math.abs(rate) < 0.05 ? 'slack' : rate > 0 ? 'rising' : 'falling';
  return { ...rec, levelMsl: last.levelM, trend, rateMPerH: rate };
}

export async function tideLevel(query: TideLevelQuery): Promise<Tide> {
  const station = String(query.station);
  const parsed = schema.safeParse(await getJson(coopsUrl({
    product: 'water_level',
    station,
    range: query.rangeHours ?? 2,
    datum: query.datum ?? 'MSL',
  }), query));
  if (!parsed.success) throw new FeedError('NOAA CO-OPS water level missing', 'noaa-coops');
  const samples: TideSample[] = [];
  for (const row of parsed.data.data ?? []) {
    const t = stamp(row.t), levelM = Number(row.v);
    if (!t || !Number.isFinite(levelM) || row.v === '') continue;
    samples.push({ t, levelM });
  }
  const last = samples.at(-1);
  if (!last) throw new FeedError('no water level', 'noaa-coops');
  return {
    id: `noaa-coops:${station}`,
    t: last.t,
    basis: 'observed',
    citation: CITATIONS.coops,
    station,
    levelMsl: last.levelM,
    trend: 'slack',
    rateMPerH: 0,
    samples,
  };
}

export async function tideDatums(query: TideStationQuery): Promise<TideDatums> {
  const station = String(query.station);
  const raw = await getJson(`${SOURCES.coops.stations}/${station}/datums.json?units=metric`, query) as { datums?: { name?: string; value?: number }[] };
  const datum = (name: string) => {
    const row = raw.datums?.find((item) => item.name === name);
    if (row?.value == null) throw new FeedError(`missing datum ${name}`, 'noaa-coops');
    return row.value;
  };
  return { station, mllwM: datum('MLLW'), mslM: datum('MSL'), mhhwM: datum('MHHW') };
}

export async function tideFloodLevels(query: TideStationQuery): Promise<TideFloodLevels> {
  const station = String(query.station);
  const raw = await getJson(`${SOURCES.coops.stations}/${station}/floodlevels.json`, query) as {
    nws_minor?: number | null; nos_minor?: number | null;
    nws_moderate?: number | null; nos_moderate?: number | null;
    nws_major?: number | null; nos_major?: number | null;
  };
  const meters = (ft: number | null | undefined) => (typeof ft === 'number' ? round(ft * FT, 3) : undefined);
  return compact({
    station,
    minorM: meters(raw.nws_minor ?? raw.nos_minor),
    moderateM: meters(raw.nws_moderate ?? raw.nos_moderate),
    majorM: meters(raw.nws_major ?? raw.nos_major),
  });
}

export async function tidePredictions(query: TidePredictionsQuery): Promise<TidePredictions> {
  const station = String(query.station);
  const datum = query.datum ?? 'MLLW';
  const hours = query.hours ?? 96;
  const begin = ymd(nowOf(query) - 864e5);
  const base = { station, product: 'predictions', datum, begin_date: begin, range: hours };
  const six = await getJson(coopsUrl({ ...base, interval: query.intervalMin ?? 6 }), query) as { predictions?: { t: string; v: string }[]; error?: { message?: string } };
  const hilo = await getJson(coopsUrl({ ...base, interval: 'hilo' }), query) as { predictions?: { t: string; v: string; type?: string }[]; error?: { message?: string } };
  if (!six.predictions || !hilo.predictions) throw new FeedError(six.error?.message ?? hilo.error?.message ?? 'CO-OPS predictions missing', 'noaa-coops');
  const samples: TideSample[] = six.predictions.flatMap((row) => {
    const t = stamp(row.t), levelM = Number(row.v);
    return t && Number.isFinite(levelM) ? [{ t, levelM }] : [];
  });
  const highLow: TideHighLow[] = hilo.predictions.flatMap((row) => {
    const t = stamp(row.t), levelM = Number(row.v);
    if (!t || !Number.isFinite(levelM)) return [];
    return [{ t, type: String(row.type ?? '').startsWith('H') ? 'H' : 'L', levelM }];
  });
  const last = samples.at(-1);
  return {
    id: `noaa-coops:pred:${station}`,
    t: last?.t ?? nowOf(query),
    basis: 'estimated',
    citation: CITATIONS.coops,
    station,
    datum,
    samples,
    highLow,
  };
}

function numOrUndef(v: string | undefined): number | undefined {
  return v == null || v === '' ? undefined : Number(v);
}

export async function waterTemperature(query: TideStationQuery): Promise<WaterTemperature> {
  const station = String(query.station);
  const raw = await getJson(coopsUrl({ station, product: 'water_temperature', range: 24 }), query) as { data?: { t?: string; v?: string }[] };
  const samples: WaterTempSample[] = [];
  for (const row of raw.data ?? []) {
    const t = row.t ? stamp(row.t) : undefined;
    const valueC = numOrUndef(row.v);
    if (!t || valueC == null || !Number.isFinite(valueC)) continue;
    samples.push({ t, valueC });
  }
  const last = samples.at(-1);
  if (!last) throw new FeedError('no water temperature', 'noaa-coops');
  return { id: `noaa-coops:wt:${station}`, t: last.t, basis: 'observed', citation: CITATIONS.coops, station, valueC: last.valueC, samples };
}

export async function harborCurrent(query: TideStationQuery): Promise<HarborCurrent> {
  const station = String(query.station);
  const raw = await getJson(coopsUrl({ station, product: 'currents', range: 24 }), query) as { data?: { t?: string; s?: string; d?: string }[]; error?: { message?: string } };
  const samples: HarborCurrentSample[] = [];
  for (const row of raw.data ?? []) {
    const t = row.t ? stamp(row.t) : undefined;
    const speed = numOrUndef(row.s), towardDeg = numOrUndef(row.d);
    if (!t || speed == null || towardDeg == null || !Number.isFinite(speed) || !Number.isFinite(towardDeg)) continue;
    samples.push({ t, speedMps: speed / 100, towardDeg });
  }
  const last = samples.at(-1);
  if (!last) throw new FeedError(raw.error?.message ?? 'no currents', 'noaa-coops');
  return { id: `noaa-coops:cur:${station}`, t: last.t, basis: 'observed', citation: CITATIONS.coops, station, speedMps: last.speedMps, towardDeg: last.towardDeg, samples };
}

export async function harborWind(query: TideStationQuery): Promise<HarborWind> {
  const station = String(query.station);
  const raw = await getJson(coopsUrl({ station, product: 'wind', range: 24 }), query) as { data?: { t?: string; s?: string; g?: string; d?: string }[] };
  const samples: HarborWindSample[] = [];
  for (const row of raw.data ?? []) {
    const t = row.t ? stamp(row.t) : undefined;
    if (!t) continue;
    samples.push(compact({ t, speedMps: numOrUndef(row.s), gustMps: numOrUndef(row.g), fromDeg: numOrUndef(row.d) }));
  }
  const last = samples.at(-1);
  if (!last) throw new FeedError('no wind', 'noaa-coops');
  return compact({
    id: `noaa-coops:wind:${station}`,
    t: last.t,
    basis: 'observed',
    citation: CITATIONS.coops,
    station,
    speedMps: last.speedMps,
    gustMps: last.gustMps,
    fromDeg: last.fromDeg,
    samples,
  });
}

import { CITATIONS, fill, SOURCES, withQuery } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson, nowOf } from '../http.js';
import { compact, round, ts } from '../parse.js';
import type { Bounds, FeedIo } from '../types/record.js';
import type { RiverFloodGauge, RiverGauge, RiverStageSample } from '../types/water.js';

const FT = 0.3048;

export interface RiverGaugeQuery extends FeedIo {
  station: string;
}

export interface RiverGaugesQuery extends FeedIo {
  bounds: Bounds;
  maxAgeMs?: number;
}

function meters(value: number, unit?: string): number {
  return unit === 'ft' ? value * FT : value;
}

async function stageSamples(query: RiverGaugeQuery): Promise<RiverStageSample[]> {
  try {
    const raw = await getJson(fill(SOURCES.nwps.stageflowObserved, { station: query.station }), query) as {
      primaryUnits?: string;
      data?: { validTime?: string; primary?: number }[];
    };
    const samples: RiverStageSample[] = [];
    for (const row of raw.data ?? []) {
      const t = ts(row.validTime);
      const stage = Number(row.primary);
      if (!t || !Number.isFinite(stage) || stage <= -999) continue;
      samples.push({ t, stageFt: raw.primaryUnits === 'm' ? stage / FT : stage });
    }
    return samples;
  } catch {
    return [];
  }
}

export async function riverGauge(query: RiverGaugeQuery): Promise<RiverGauge> {
  const [raw, samples] = await Promise.all([
    getJson(fill(SOURCES.nwps.gauge, { station: query.station }), query) as Promise<{
      name?: string;
      latitude?: number;
      longitude?: number;
      status?: { observed?: { validTime?: string; primary?: number; secondary?: number; floodCategory?: string } };
      flood?: { categories?: Record<string, { stage?: number }> };
    }>,
    stageSamples(query),
  ]);
  const observed = raw.status?.observed;
  const t = ts(observed?.validTime);
  const stageFt = Number(observed?.primary);
  if (!t || !Number.isFinite(stageFt) || stageFt === -999) throw new FeedError(`${query.station} has no current stage`, 'nwps');
  const cats = raw.flood?.categories ?? {};
  const flow = Number(observed?.secondary);
  const recent = samples.filter((row) => t - row.t <= 48 * 3600e3 && row.t <= t + 3600e3);
  return compact({
    id: `nwps:${query.station}`,
    t,
    basis: 'observed',
    citation: CITATIONS.nwps,
    station: query.station,
    name: raw.name,
    lat: raw.latitude,
    lon: raw.longitude,
    stageFt,
    flowCfs: Number.isFinite(flow) ? Math.round(flow * 1000) : undefined,
    category: String(observed?.floodCategory ?? 'no_flooding').replace(/_/g, ' '),
    actionStageFt: Number(cats.action?.stage) || undefined,
    floodStageFt: Number(cats.minor?.stage) || undefined,
    moderateStageFt: Number(cats.moderate?.stage) || undefined,
    majorStageFt: Number(cats.major?.stage) || undefined,
    samples: recent.length ? recent : undefined,
  });
}

export async function riverGauges(query: RiverGaugesQuery): Promise<RiverFloodGauge[]> {
  const raw = await getJson(withQuery(SOURCES.nwps.gauges, {
    'bbox.xmin': query.bounds.west,
    'bbox.ymin': query.bounds.south,
    'bbox.xmax': query.bounds.east,
    'bbox.ymax': query.bounds.north,
    srid: 'EPSG_4326',
  }), { ...query, timeoutMs: query.timeoutMs ?? 40_000 }) as {
    gauges?: {
      lid?: string;
      name?: string;
      latitude?: number;
      longitude?: number;
      status?: {
        observed?: { validTime?: string; primary?: number; primaryUnit?: string; floodCategory?: string };
        forecast?: { validTime?: string; primary?: number; floodCategory?: string };
      };
    }[];
  };
  const now = nowOf(query);
  const maxAge = query.maxAgeMs ?? 6 * 3600e3;
  const out: RiverFloodGauge[] = [];
  for (const gauge of raw.gauges ?? []) {
    const observed = gauge.status?.observed;
    const forecast = gauge.status?.forecast;
    const t = ts(observed?.validTime);
    if (!gauge.lid || !observed || !t || observed.primary === -999 || now - t > maxAge) continue;
    if (gauge.latitude == null || gauge.longitude == null) continue;
    const forecastT = ts(forecast?.validTime);
    const liveForecast = forecast && forecast.primary !== -999 && forecastT && forecastT > now ? forecast : undefined;
    out.push(compact({
      id: `nwps:${gauge.lid}`,
      t,
      basis: 'observed',
      citation: CITATIONS.nwps,
      station: gauge.lid,
      name: String(gauge.name ?? gauge.lid).replace(/ \(IN MLLW\)/, ''),
      lat: gauge.latitude,
      lon: gauge.longitude,
      stageM: round(meters(Number(observed.primary), observed.primaryUnit), 2) ?? 0,
      category: String(observed.floodCategory ?? 'no_flooding').replace(/_/g, ' '),
      forecastPeakM: liveForecast ? round(meters(Number(liveForecast.primary), observed.primaryUnit), 2) : undefined,
      forecastCategory: liveForecast?.floodCategory,
      forecastT: liveForecast ? forecastT : undefined,
    }));
  }
  return out;
}

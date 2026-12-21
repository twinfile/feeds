import { CITATIONS, SOURCES } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson, nowOf } from '../http.js';
import { compact, ts } from '../parse.js';
import type { FeedIo, Point } from '../types/record.js';
import type { SpaceWeather } from '../types/hazards.js';

export interface SpaceWeatherQuery extends FeedIo {
  at: Point;
  /** degrees of longitude either side of the point when sampling the oval */
  lonSpan?: number;
  /** degrees north of the point treated as the northern horizon */
  northSpan?: number;
}

const swpcUrl = (path: string) => `${SOURCES.swpc.base}${path}`;

interface KpRow { t: number; kp: number; kind: string }

function parseKp(raw: unknown): KpRow[] {
  if (!Array.isArray(raw)) throw new FeedError('SWPC Kp forecast is not an array', 'swpc');
  return raw.map((row) => {
    if (Array.isArray(row)) return { t: ts(String(row[0]).replace(' ', 'T') + 'Z') ?? NaN, kp: +row[1], kind: String(row[2] ?? '') };
    const r = row as { time_tag?: string; kp?: unknown; observed?: string };
    return { t: ts(String(r.time_tag ?? '').replace(' ', 'T') + 'Z') ?? NaN, kp: +Number(r.kp), kind: String(r.observed ?? '') };
  }).filter((r) => Number.isFinite(r.t) && Number.isFinite(r.kp));
}

function auroraAt(raw: unknown, at: Point, lonSpan: number, northSpan: number): { overhead?: number; north?: number; observationTime?: number } {
  const ov = raw as { coordinates?: [number, number, number][]; 'Observation Time'?: string } | undefined;
  if (!ov?.coordinates) return {};
  const lon0 = ((at.lon % 360) + 360) % 360;
  let overhead = 0, north = 0;
  for (const [lon, lat, p] of ov.coordinates) {
    const dlon = Math.abs((((lon - lon0) % 360) + 540) % 360 - 180);
    if (dlon > lonSpan) continue;
    if (Math.round(lat) === Math.round(at.lat)) overhead = Math.max(overhead, p);
    else if (lat > at.lat && lat <= at.lat + northSpan) north = Math.max(north, p);
  }
  return { overhead, north, observationTime: ts(ov['Observation Time']) };
}

function first<T>(raw: unknown): T | undefined {
  return Array.isArray(raw) ? raw[0] as T : raw as T | undefined;
}

export interface SwpcScaleAlert {
  scale: 'R' | 'S' | 'G';
  level: number;
  beginTime: string;
  description: string;
}

function parseSwpcScaleRow(row: unknown): SwpcScaleAlert | undefined {
  if (!Array.isArray(row) || row.length < 4) return undefined;
  const [dateLabel, rScale, sScale, gScale] = row;
  const beginTime = typeof dateLabel === 'string' ? dateLabel : new Date().toISOString();
  const scales: Array<{ scale: SwpcScaleAlert['scale']; level: number }> = [
    { scale: 'R', level: Number(rScale) },
    { scale: 'S', level: Number(sScale) },
    { scale: 'G', level: Number(gScale) },
  ];
  const active = scales.find((entry) => Number.isFinite(entry.level) && entry.level > 0);
  if (!active) return undefined;
  return {
    scale: active.scale,
    level: active.level,
    beginTime,
    description: `NOAA SWPC ${active.scale}${active.level} space weather scale active (${beginTime})`,
  };
}

/** Active R/S/G scale rows from the SWPC scales table. */
export async function fetchSwpcScaleAlerts(io: FeedIo = {}): Promise<SwpcScaleAlert[]> {
  const payload = await getJson(swpcUrl(SOURCES.swpc.scales), io);
  const rows = Array.isArray(payload) ? payload.slice(1) : [];
  return rows.map(parseSwpcScaleRow).filter((event): event is SwpcScaleAlert => event != null);
}

export async function spaceWeather(query: SpaceWeatherQuery): Promise<SpaceWeather> {
  const now = nowOf(query);
  const lonSpan = query.lonSpan ?? 2;
  const northSpan = query.northSpan ?? 6;
  const [k, o, f, w, b, sc] = await Promise.allSettled([
    getJson(swpcUrl(SOURCES.swpc.kpForecast), query),
    getJson(swpcUrl(SOURCES.swpc.aurora), query),
    getJson(swpcUrl(SOURCES.swpc.flares), query),
    getJson(swpcUrl(SOURCES.swpc.solarWind), query),
    getJson(swpcUrl(SOURCES.swpc.magneticField), query),
    getJson(swpcUrl(SOURCES.swpc.scales), query),
  ]);
  if (k.status === 'rejected') throw k.reason;
  const rows = parseKp(k.value);
  const obs = rows.filter((r) => r.kind !== 'predicted' && r.t <= now).at(-1);
  const next = rows.filter((r) => r.t > now - 3 * 36e5 && r.t < now + 36 * 36e5 && r.kind === 'predicted');
  const peak = next.reduce<KpRow | undefined>((m, r) => (!m || r.kp > m.kp ? r : m), next[0] ?? obs);
  const kpSeries = rows.filter((r) => r.kind !== 'predicted' && r.t <= now && now - r.t <= 48 * 3600e3).map((r) => r.kp);
  const oval = o.status === 'fulfilled' ? auroraAt(o.value, query.at, lonSpan, northSpan) : {};
  const flare = f.status === 'fulfilled' ? first<{ current_class?: string; max_class?: string; max_time?: string; begin_time?: string; end_time?: string }>(f.value) : undefined;
  const wind = w.status === 'fulfilled' ? first<{ proton_speed?: number; WindSpeed?: string }>(w.value) : undefined;
  const mag = b.status === 'fulfilled' ? first<{ bz_gsm?: number; Bz?: string }>(b.value) : undefined;
  const scales = sc.status === 'fulfilled' ? (sc.value as { '0'?: { R?: { Scale?: string }; S?: { Scale?: string }; G?: { Scale?: string } } })['0'] : undefined;
  const flareT = ts(flare?.max_time);
  return compact({
    id: `swpc:${query.at.lat.toFixed(2)},${query.at.lon.toFixed(2)}`,
    t: obs?.t ?? now,
    basis: 'observed',
    citation: CITATIONS.swpc,
    at: query.at,
    kp: obs?.kp,
    kpPeakNext36h: peak?.kp,
    kpPeakAt: peak?.t,
    kpSeries: kpSeries.length ? kpSeries : undefined,
    probabilityOverhead: oval.overhead,
    probabilityNorth: oval.north,
    solarWindKmS: wind?.proton_speed ?? (wind?.WindSpeed ? +wind.WindSpeed : undefined),
    bzNt: mag?.bz_gsm ?? (mag?.Bz ? +mag.Bz : undefined),
    xrayClass: flare?.current_class,
    lastFlare: flare?.max_class && flareT ? compact({ class: flare.max_class, t: flareT, start: ts(flare.begin_time), end: ts(flare.end_time) }) : undefined,
    scales: scales ? { R: +Number(scales.R?.Scale ?? 0), S: +Number(scales.S?.Scale ?? 0), G: +Number(scales.G?.Scale ?? 0) } : undefined,
    observationTime: oval.observationTime,
  });
}

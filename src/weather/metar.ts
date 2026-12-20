import { z } from 'zod';
import { SOURCES, withQuery } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson } from '../http.js';
import { num, ts } from '../parse.js';
import type { FeedIo } from '../types/record.js';
import type { WeatherCondition } from '../types/weather.js';
import { OKTA, type StationObs } from './obs.js';

const MPS_PER_KNOT = 0.514444;

const metarSchema = z.object({
  obsTime: z.union([z.string(), z.number()]).optional(),
  wxString: z.string().nullable().optional(),
  visib: z.union([z.string(), z.number()]).nullable().optional(),
  temp: z.number().nullable().optional(),
  dewp: z.number().nullable().optional(),
  wspd: z.number().nullable().optional(),
  wdir: z.number().nullable().optional(),
  wgst: z.number().nullable().optional(),
  slp: z.number().nullable().optional(),
  altim: z.number().nullable().optional(),
  clouds: z.array(z.object({
    cover: z.string().optional(),
    base: z.number().nullable().optional(),
  }).passthrough()).nullable().optional(),
}).passthrough();

function wxFromMetar(wxString: string | null | undefined): WeatherCondition | undefined {
  const w = String(wxString ?? '').split(/\s+/).filter((x) => x && !x.startsWith('VC'));
  const has = (re: RegExp) => w.some((x) => re.test(x));
  if (has(/TS/)) return 'thunder';
  if (has(/PL|FZRA|FZDZ|GS|GR/) || (has(/RA/) && has(/SN/))) return 'sleet';
  if (has(/SN|SG/)) return 'snow';
  if (has(/RA|DZ|UP/)) return 'rain';
  if (has(/FG/)) return 'fog';
  return undefined;
}

export function parseMetar(raw: unknown): StationObs | undefined {
  const parsed = metarSchema.safeParse(raw);
  if (!parsed.success) return undefined;
  const m = parsed.data;
  const t = ts(m.obsTime);
  if (!t) return undefined;
  const vis = /^([\d.]+)/.exec(String(m.visib ?? ''));
  return {
    t,
    from: 'awc',
    tempC: num(m.temp ?? undefined),
    dewC: num(m.dewp ?? undefined),
    windMps: num(m.wspd ?? undefined) !== undefined ? (m.wspd as number) * MPS_PER_KNOT : undefined,
    windDir: num(m.wdir ?? undefined),
    gustMps: num(m.wgst ?? undefined) !== undefined ? (m.wgst as number) * MPS_PER_KNOT : undefined,
    pressureHpa: num(m.slp ?? undefined) ?? num(m.altim ?? undefined),
    visibilityM: vis?.[1] ? Math.round(+vis[1] * 1609.344) : undefined,
    wx: wxFromMetar(m.wxString),
    layers: (m.clouds ?? []).map((l) => ({
      amount: OKTA[l.cover ?? ''] ?? 0,
      baseM: num(l.base ?? undefined) !== undefined ? (l.base as number) * 0.3048 : undefined,
    })),
  };
}

export async function fetchMetar(station: string, io: FeedIo = {}): Promise<StationObs | undefined> {
  const id = station.trim().toUpperCase();
  if (!/^[A-Z0-9]{3,5}$/.test(id)) throw new FeedError(`invalid station ${station}`, 'awc');
  const raw = await getJson(withQuery(SOURCES.metar.observation, { ids: id, format: 'json' }), io);
  const row = Array.isArray(raw) ? raw[0] : raw;
  return parseMetar(row);
}

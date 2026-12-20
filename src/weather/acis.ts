import { CITATIONS, SOURCES, withQuery } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson, nowOf } from '../http.js';
import { compact, round } from '../parse.js';
import type { ClimateDay, ClimateNormals } from '../types/climate.js';
import type { FeedIo } from '../types/record.js';

export interface ClimateHistoryQuery extends FeedIo {
  station: string;
  startDate: string;
  endDate: string;
}

export interface ClimateNormalsQuery extends FeedIo {
  station: string;
  date: string;
  recordsFromYear: number;
}

function acisUrl(params: object): string {
  return withQuery(SOURCES.acis.station, { params: JSON.stringify(params) });
}

function fToC(v: unknown): number | undefined {
  if (v === 'T') return 0;
  return typeof v === 'string' && /^-?[\d.]+$/.test(v) ? round((+v - 32) / 1.8) : typeof v === 'number' ? round((v - 32) / 1.8) : undefined;
}

function inchToMm(v: unknown): number | undefined {
  if (v === 'T') return 0;
  if (v === 'M' || v == null || v === '') return undefined;
  const n = typeof v === 'number' ? v : /^-?[\d.]+$/.test(String(v)) ? +String(v) : undefined;
  return n === undefined ? undefined : round(n * 25.4);
}

function yearOf(v: unknown): number | undefined {
  return v ? +String(v).slice(0, 4) : undefined;
}

export async function climateHistory(query: ClimateHistoryQuery): Promise<ClimateDay[]> {
  const raw = await getJson(acisUrl({
    sid: query.station,
    sdate: query.startDate,
    edate: query.endDate,
    elems: ['maxt', 'mint', 'pcpn', 'snow', 'snwd'],
  }), query);
  const rows = (raw as { data?: unknown[] }).data;
  if (!Array.isArray(rows)) throw new FeedError('ACIS climate history missing', 'acis');
  return rows.map((row) => {
    const [date, maxt, mint, pcpn, snow, snwd] = row as string[];
    return compact({
      date: String(date),
      minC: fToC(mint),
      maxC: fToC(maxt),
      precipMm: inchToMm(pcpn),
      snowMm: inchToMm(snow),
      snowDepthMm: inchToMm(snwd),
      trace: snow === 'T' || snwd === 'T' || undefined,
    });
  }).filter((row) => row.maxC !== undefined);
}

export async function climateNormals(query: ClimateNormalsQuery): Promise<ClimateNormals> {
  const md = query.date.slice(5);
  const year = +query.date.slice(0, 4);
  const normals = await getJson(acisUrl({
    sid: query.station,
    sdate: query.date,
    edate: query.date,
    elems: [{ name: 'maxt', normal: '1' }, { name: 'mint', normal: '1' }, { name: 'pcpn', normal: '1' }, { name: 'snow', normal: '1' }],
  }), { ...query, timeoutMs: query.timeoutMs ?? 40_000 });
  const records = await getJson(acisUrl({
    sid: query.station,
    sdate: `${query.recordsFromYear}-${md}`,
    edate: `${year - 1}-${md}`,
    elems: [
      { name: 'maxt', interval: [1, 0, 0], duration: 1, smry: { reduce: 'max', add: 'date' }, smry_only: 1 },
      { name: 'mint', interval: [1, 0, 0], duration: 1, smry: { reduce: 'min', add: 'date' }, smry_only: 1 },
      { name: 'snow', interval: [1, 0, 0], duration: 1, smry: { reduce: 'max', add: 'date' }, smry_only: 1 },
    ],
  }), { ...query, timeoutMs: query.timeoutMs ?? 40_000 });
  const day = (normals as { data?: unknown[] }).data?.[0] as unknown[] | undefined;
  if (!day) throw new FeedError('ACIS climate normals missing', 'acis');
  const [, nx, nn, np, ns] = day;
  const [hi, lo, sn] = ((records as { smry?: unknown[] }).smry ?? []) as [unknown, unknown][];
  const snow = Array.isArray(sn) ? sn : undefined;
  return compact({
    id: `acis:normals:${query.station}:${query.date}`,
    t: nowOf(query),
    basis: 'historical',
    citation: CITATIONS.acis,
    date: query.date,
    station: query.station,
    highC: fToC(nx),
    lowC: fToC(nn),
    precipMm: inchToMm(np),
    snowMm: inchToMm(ns),
    recordHighC: fToC(hi?.[0]),
    recordHighYear: yearOf(hi?.[1]),
    recordLowC: fToC(lo?.[0]),
    recordLowYear: yearOf(lo?.[1]),
    recordSnowMm: snow && +String(snow[0]) > 0 ? inchToMm(snow[0]) : undefined,
    recordSnowYear: snow && +String(snow[0]) > 0 ? yearOf(snow[1]) : undefined,
  });
}

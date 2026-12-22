import { CITATIONS, SOURCES, fill } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson, nowOf } from '../http.js';
import { compact, inBounds } from '../parse.js';
import type { Bounds, FeedIo } from '../types/record.js';
import type { BikeStation, LineStatus } from '../types/transit.js';

export interface TflBikeQuery extends FeedIo {
  bounds?: Bounds;
}

export interface TflLineStatusQuery extends FeedIo {
  modes?: string;
}

type BikeRow = {
  id?: string;
  commonName?: string;
  lat?: number;
  lon?: number;
  additionalProperties?: { key?: string; value?: string }[];
};

type LineRow = {
  id?: string;
  name?: string;
  lineStatuses?: {
    statusSeverityDescription?: string;
    reason?: string;
    validityPeriods?: { fromDate?: string; toDate?: string; isNow?: boolean }[];
  }[];
};

const prop = (row: BikeRow, key: string) => row.additionalProperties?.find((p) => p.key === key)?.value;
const num = (v: string | undefined) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };

function severityOf(text: string): 0 | 1 | 2 | 3 {
  if (/suspend|closed|closure/i.test(text)) return 3;
  if (/severe/i.test(text)) return 2;
  if (/minor|reduced|delay|part/i.test(text)) return 1;
  return 0;
}

/** Santander Cycles and other TfL BikePoint docks. */
export async function tflBikePoints(query: TflBikeQuery = {}): Promise<BikeStation[]> {
  const raw = await getJson(SOURCES.tfl.bikePoint, query);
  if (!Array.isArray(raw)) throw new FeedError('TfL BikePoint list missing', 'tfl');
  const now = nowOf(query), out: BikeStation[] = [];
  for (const item of raw as BikeRow[]) {
    if (item.lat == null || item.lon == null) continue;
    if (query.bounds && !inBounds(item.lat, item.lon, query.bounds)) continue;
    const bikes = num(prop(item, 'NbBikes')), ebikes = num(prop(item, 'NbEBikes'));
    const docks = num(prop(item, 'NbEmptyDocks')), capacity = num(prop(item, 'NbDocks'));
    const installed = prop(item, 'Installed') !== 'false', locked = prop(item, 'Locked') === 'true';
    out.push(compact({
      id: `tfl-bike:${String(item.id ?? '').replace(/^BikePoints_/, '')}`,
      t: now,
      basis: 'observed',
      citation: CITATIONS.tfl,
      name: item.commonName ?? 'Santander Cycles',
      lat: item.lat,
      lon: item.lon,
      bikes,
      ebikes,
      docks,
      capacity,
      renting: installed && !locked,
      returning: installed && !locked,
      installed,
      locked,
    }));
  }
  return out;
}

/** TfL line-level status. Good Service rows are omitted. */
export async function tflLineStatus(query: TflLineStatusQuery = {}): Promise<LineStatus[]> {
  const modes = query.modes ?? SOURCES.tfl.defaultModes;
  const raw = await getJson(fill(SOURCES.tfl.lineStatus, { modes }, false), query);
  if (!Array.isArray(raw)) throw new FeedError('TfL line status list missing', 'tfl');
  const now = nowOf(query), out: LineStatus[] = [];
  for (const line of raw as LineRow[]) {
    for (const st of line.lineStatuses ?? []) {
      const text = st.statusSeverityDescription ?? '';
      if (!text || /^good service$/i.test(text)) continue;
      const period = (st.validityPeriods ?? []).find((p) => p.isNow) ?? st.validityPeriods?.[0];
      const start = Date.parse(period?.fromDate ?? '') || now;
      const end = Date.parse(period?.toDate ?? '') || undefined;
      out.push(compact({
        id: `tfl-line:${line.id ?? line.name}:${text}`,
        t: now,
        basis: 'observed',
        citation: CITATIONS.tfl,
        line: String(line.id ?? line.name ?? ''),
        name: String(line.name ?? line.id ?? ''),
        status: text,
        reason: st.reason,
        start,
        end,
        severity: severityOf(text),
      }));
    }
  }
  return out;
}

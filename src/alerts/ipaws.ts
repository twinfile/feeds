import { CITATIONS, SOURCES, withQuery } from '../catalog.js';
import { getJson, nowOf } from '../http.js';
import { compact, ts } from '../parse.js';
import type { FeedIo } from '../types/record.js';
import type { WeatherAlert } from '../types/alerts.js';

export interface IpawsQuery extends FeedIo {
  days?: number;
}

export interface IpawsArchiveQuery extends FeedIo {
  filter?: string;
  skip?: number;
  top?: number;
  orderby?: string;
  select?: string;
}

type IpawsArchivePayload = {
  value?: Record<string, unknown>[];
  IpawsArchivedAlerts?: Record<string, unknown>[];
};

export function ipawsArchiveRows(raw: unknown): Record<string, unknown>[] {
  const payload = raw as IpawsArchivePayload;
  return payload.IpawsArchivedAlerts ?? payload.value ?? [];
}

/** Raw OpenFEMA IPAWS archive page for ingest pipelines that keep provider rows. */
export async function fetchIpawsArchive(query: IpawsArchiveQuery = {}): Promise<unknown> {
  const url = withQuery(SOURCES.ipaws.archive, {
    $filter: query.filter,
    $orderby: query.orderby ?? 'sent desc',
    $top: query.top ?? 1000,
    $skip: query.skip,
    $select: query.select,
  });
  return getJson(url, { ...query, timeoutMs: query.timeoutMs ?? 40_000 });
}

function ipawsGeocodes(info: Record<string, unknown> | undefined): string[] | undefined {
  const areas = Array.isArray(info?.area) ? info.area as { geocode?: { value?: string }[] }[] : [];
  const codes = areas.flatMap((area) => (area.geocode ?? []).map((g) => g.value).filter((v): v is string => Boolean(v)));
  return codes.length ? codes : undefined;
}

export async function ipawsAlerts(query: IpawsQuery = {}): Promise<WeatherAlert[]> {
  const now = nowOf(query);
  const since = new Date(now - (query.days ?? 14) * 864e5).toISOString();
  const raw = await fetchIpawsArchive({
    ...query,
    filter: `sent gt '${since}'`,
    select: 'identifier,sender,sent,status,msgType,info',
  });
  const out: WeatherAlert[] = [];
  for (const row of ipawsArchiveRows(raw)) {
    const t = ts(row.sent); if (!t) continue;
    const info = Array.isArray(row.info) ? row.info[0] as Record<string, unknown> : undefined;
    out.push(compact({
      id: `ipaws:${row.identifier}`,
      t,
      basis: 'observed',
      citation: CITATIONS.ipaws,
      event: String(info?.event ?? row.msgType ?? 'Alert'),
      headline: info?.headline ? String(info.headline) : undefined,
      description: info?.description ? String(info.description) : undefined,
      area: String((info?.area as { areaDesc?: string }[] | undefined)?.[0]?.areaDesc ?? row.sender ?? ''),
      severity: 1,
      office: row.sender ? String(row.sender) : undefined,
      geocodes: ipawsGeocodes(info),
    }));
  }
  return out;
}

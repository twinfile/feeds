import { CITATIONS, SOURCES, withQuery } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson, nowOf } from '../http.js';
import { compact, ts } from '../parse.js';
import type { FeedIo } from '../types/record.js';
import type { InternetOutage } from '../types/internet.js';

export interface CloudflareRadarOutagesQuery extends FeedIo {
  token: string;
  location?: string;
  dateRange?: string;
  limit?: number;
  query?: string;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' ? value as Record<string, unknown> : undefined;
}

function stringList(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const rows = value.map((item) => String(item)).filter(Boolean);
  return rows.length ? rows : undefined;
}

function asnList(value: unknown): number[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const rows = value.map((item) => Number(item)).filter((n) => Number.isFinite(n));
  return rows.length ? rows : undefined;
}

/** Parse Cloudflare Radar outage annotations into cited records. */
export function parseCloudflareRadarOutages(raw: unknown, now = Date.now()): InternetOutage[] {
  const body = asRecord(raw);
  const result = asRecord(body?.result);
  const rows = Array.isArray(result?.annotations) ? result.annotations : [];
  const out: InternetOutage[] = [];
  for (const item of rows) {
    const row = asRecord(item);
    if (!row || row.id == null) continue;
    const start = ts(row.startDate) ?? now;
    const end = ts(row.endDate);
    const outage = asRecord(row.outage);
    const locations = stringList(row.locations);
    const scope = typeof row.scope === 'string' ? row.scope : undefined;
    const description = typeof row.description === 'string' ? row.description : undefined;
    out.push(compact({
      id: `cloudflare-radar:${row.id}`,
      t: start,
      basis: 'observed',
      citation: CITATIONS.cloudflareRadar,
      source: 'cloudflare-radar',
      title: scope || description || locations?.[0] || 'Internet outage',
      detail: description,
      start,
      end,
      durationSec: end && end > start ? Math.round((end - start) / 1000) : undefined,
      location: locations?.[0],
      locations,
      asns: asnList(row.asns),
      cause: typeof outage?.outageCause === 'string' ? outage.outageCause : undefined,
      outageType: typeof outage?.outageType === 'string' ? outage.outageType : undefined,
      url: String(SOURCES.cloudflareRadar.outageCenter),
    }));
  }
  return out;
}

/** Cloudflare Radar outage annotations. The caller supplies a Radar Read token. */
export async function cloudflareRadarOutages(query: CloudflareRadarOutagesQuery): Promise<InternetOutage[]> {
  if (!query.token) throw new FeedError('Cloudflare Radar token required', 'cloudflareRadar');
  const url = withQuery(String(SOURCES.cloudflareRadar.outages), {
    format: 'json',
    dateRange: query.dateRange ?? '7d',
    limit: query.limit ?? 20,
    location: query.location,
    query: query.query,
  });
  const raw = await getJson(url, { ...query, timeoutMs: query.timeoutMs ?? 20_000 }, {
    authorization: `Bearer ${query.token}`,
  });
  return parseCloudflareRadarOutages(raw, nowOf(query));
}

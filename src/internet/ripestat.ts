import { CITATIONS, SOURCES, fill, withQuery } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson, nowOf } from '../http.js';
import { compact, num, ts } from '../parse.js';
import type { FeedIo } from '../types/record.js';
import type { RoutingVisibility } from '../types/internet.js';

export interface RipestatRoutingQuery extends FeedIo {
  asn: string | number;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' ? value as Record<string, unknown> : undefined;
}

function queryTime(value: unknown): number | undefined {
  if (typeof value === 'string' && value.trim() && !/[zZ]|[+-]\d\d:?\d\d$/.test(value.trim())) {
    return ts(`${value.trim()}Z`);
  }
  return ts(value);
}

/** Normalize `3`, `AS3`, or `as3` to `AS3`. */
export function normalizeAsn(asn: string | number): string {
  const text = String(asn).trim().toUpperCase().replace(/^AS/, '');
  if (!/^\d+$/.test(text)) throw new FeedError(`invalid ASN ${asn}`, 'ripeStat');
  return `AS${text}`;
}

/** Parse RIPEstat routing-status into a cited visibility record. */
export function parseRipestatRouting(raw: unknown, asn: string, now = Date.now()): RoutingVisibility {
  const data = asRecord(asRecord(raw)?.data) ?? asRecord(raw);
  if (!data) throw new FeedError('RIPEstat payload is not routing status', 'ripeStat');
  const visibility = asRecord(asRecord(data.visibility)?.v4);
  const announced = asRecord(asRecord(data.announced_space)?.v4);
  const peersSeeing = num(visibility?.ris_peers_seeing);
  const peersTotal = num(visibility?.total_ris_peers);
  return compact({
    id: `ripestat-bgp:${asn}`,
    t: queryTime(data.query_time) ?? now,
    basis: 'observed',
    citation: CITATIONS.ripeStat,
    asn,
    visibleShare: peersSeeing != null && peersTotal ? peersSeeing / peersTotal : undefined,
    peersSeeing,
    peersTotal,
    prefixes4: num(announced?.prefixes),
    neighbours: num(data.observed_neighbours),
    url: fill(String(SOURCES.ripeStat.asPage), { as: asn }, false),
  });
}

/** RIPEstat IPv4 routing visibility for one ASN. */
export async function ripestatRouting(query: RipestatRoutingQuery): Promise<RoutingVisibility> {
  const asn = normalizeAsn(query.asn);
  const url = withQuery(String(SOURCES.ripeStat.routing), { resource: asn });
  const raw = await getJson(url, { ...query, timeoutMs: query.timeoutMs ?? 45_000 });
  return parseRipestatRouting(raw, asn, nowOf(query));
}

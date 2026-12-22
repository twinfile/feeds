import { CITATIONS, SOURCES, fill, withQuery } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson, nowOf } from '../http.js';
import { compact, num, ts } from '../parse.js';
import type { FeedIo } from '../types/record.js';
import type { IodaEntityType, InternetOutage, InternetReachability } from '../types/internet.js';

const ENTITY_TYPES: IodaEntityType[] = ['country', 'region', 'asn', 'geoasn'];
const SIGNAL_FIELDS = {
  bgp: 'bgpPrefixes24',
  'ping-slash24': 'activeBlocks24',
  'merit-nt': 'telescope',
} as const;

export interface IodaOutagesQuery extends FeedIo {
  entityType: IodaEntityType;
  entityCode: string;
  hours?: number;
  limit?: number;
}

export interface IodaSignalsQuery extends FeedIo {
  entityType: IodaEntityType;
  entityCode: string;
  hours?: number;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' ? value as Record<string, unknown> : undefined;
}

function entityTypeOf(value: string): IodaEntityType {
  const type = value.trim().toLowerCase() as IodaEntityType;
  if (!ENTITY_TYPES.includes(type)) throw new FeedError(`IODA entityType must be country, region, asn, or geoasn`, 'ioda');
  return type;
}

function iodaPage(entityType: IodaEntityType, entityCode: string): string {
  switch (entityType) {
    case 'country':
      return fill(String(SOURCES.ioda.countryPage), { country: entityCode }, false);
    case 'region':
      return fill(String(SOURCES.ioda.regionPage), { region: entityCode }, false);
    case 'asn':
    case 'geoasn':
      return fill(String(SOURCES.ioda.asnPage), { asn: entityCode }, false);
    default: {
      const exhaustive: never = entityType;
      return exhaustive;
    }
  }
}

function parseLocation(location: unknown): { entityType?: IodaEntityType; entityCode?: string } {
  if (typeof location !== 'string' || !location.includes('/')) return {};
  const [type, code] = location.split('/', 2);
  if (!type || !code) return {};
  try {
    return { entityType: entityTypeOf(type), entityCode: code };
  } catch {
    return {};
  }
}

function lastFinite(values: unknown): number | undefined {
  if (!Array.isArray(values)) return undefined;
  for (let i = values.length - 1; i >= 0; i--) {
    const n = num(values[i]);
    if (n !== undefined) return n;
  }
  return undefined;
}

function signalRows(raw: unknown): Record<string, unknown>[] {
  const data = asRecord(raw)?.data;
  if (!Array.isArray(data)) return [];
  return data.flatMap((row) => Array.isArray(row) ? row : [row]).map(asRecord).filter((row): row is Record<string, unknown> => Boolean(row));
}

/** Parse IODA outage events into cited records. */
export function parseIodaOutages(raw: unknown, query: Pick<IodaOutagesQuery, 'entityType' | 'entityCode'>): InternetOutage[] {
  const data = asRecord(raw)?.data;
  const rows = Array.isArray(data) ? data : [];
  const out: InternetOutage[] = [];
  for (const item of rows) {
    const row = asRecord(item);
    const start = ts(row?.start);
    if (!row || start == null) continue;
    const durationSec = num(row.duration);
    const location = parseLocation(row.location);
    const entityType = location.entityType ?? query.entityType;
    const entityCode = location.entityCode ?? query.entityCode;
    const name = typeof row.location_name === 'string' ? row.location_name : entityCode;
    const signal = typeof row.datasource === 'string' ? row.datasource : undefined;
    out.push(compact({
      id: `ioda:${entityType}:${entityCode}:${signal ?? 'event'}:${Math.round(start / 1000)}`,
      t: start,
      basis: 'observed',
      citation: CITATIONS.ioda,
      source: 'ioda',
      title: `Internet disruption detected in ${name}`,
      detail: signal ? `Signal: ${signal}` : undefined,
      start,
      end: durationSec != null ? start + durationSec * 1000 : undefined,
      durationSec,
      score: num(row.score),
      location: name,
      entityType,
      entityCode,
      signal,
      method: typeof row.method === 'string' ? row.method : undefined,
      url: iodaPage(entityType, entityCode),
    }));
  }
  return out;
}

/** Parse IODA raw signals into the latest finite reading per datasource. */
export function parseIodaSignals(raw: unknown, query: Pick<IodaSignalsQuery, 'entityType' | 'entityCode'>, now = Date.now()): InternetReachability {
  const latest: Partial<InternetReachability> = {};
  let t = now;
  let name: string | undefined;
  for (const row of signalRows(raw)) {
    const field = SIGNAL_FIELDS[row.datasource as keyof typeof SIGNAL_FIELDS];
    if (!field) continue;
    const value = lastFinite(row.values);
    if (value === undefined) continue;
    latest[field] = Math.round(value);
    if (typeof row.entityName === 'string') name = row.entityName;
    const from = num(row.from);
    const step = num(row.step) ?? 0;
    const values = Array.isArray(row.values) ? row.values : [];
    if (from != null) t = Math.max(t, (from + Math.max(values.length - 1, 0) * step) * 1000);
  }
  return compact({
    id: `ioda:signals:${query.entityType}:${query.entityCode}`,
    t,
    basis: 'observed',
    citation: CITATIONS.ioda,
    entityType: query.entityType,
    entityCode: query.entityCode,
    name,
    url: iodaPage(query.entityType, query.entityCode),
    ...latest,
  });
}

/** IODA outage events for one country, region, ASN, or geoasn. */
export async function iodaOutages(query: IodaOutagesQuery): Promise<InternetOutage[]> {
  const entityType = entityTypeOf(query.entityType);
  const entityCode = query.entityCode.trim();
  if (!entityCode) throw new FeedError('IODA entityCode required', 'ioda');
  const until = Math.floor(nowOf(query) / 1000);
  const from = until - Math.max(1, query.hours ?? 24) * 3600;
  const url = withQuery(String(SOURCES.ioda.outages), {
    from, until, entityType, entityCode, limit: query.limit ?? 20,
  });
  const raw = await getJson(url, { ...query, timeoutMs: query.timeoutMs ?? 40_000 });
  return parseIodaOutages(raw, { entityType, entityCode });
}

/** Latest IODA BGP, ping, and telescope readings for one entity. */
export async function iodaSignals(query: IodaSignalsQuery): Promise<InternetReachability> {
  const entityType = entityTypeOf(query.entityType);
  const entityCode = query.entityCode.trim();
  if (!entityCode) throw new FeedError('IODA entityCode required', 'ioda');
  const until = Math.floor(nowOf(query) / 1000);
  const from = until - Math.max(1, query.hours ?? 6) * 3600;
  const url = withQuery(fill(String(SOURCES.ioda.signals), { entityType, entityCode }, false), {
    from, until, maxPoints: 40,
  });
  const raw = await getJson(url, { ...query, timeoutMs: query.timeoutMs ?? 40_000 });
  return parseIodaSignals(raw, { entityType, entityCode }, nowOf(query));
}

import { CITATIONS, SOURCES, withQuery } from '../catalog.js';
import { getJson, nowOf } from '../http.js';
import { compact } from '../parse.js';
import type { FeedIo } from '../types/record.js';
import type { CloseApproach } from '../types/science.js';

const MONTH: Record<string, number> = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };

export interface CloseApproachQuery extends FeedIo {
  days?: number;
  distMaxAu?: number;
}

export async function jplCloseApproaches(query: CloseApproachQuery = {}): Promise<CloseApproach[]> {
  const url = withQuery(SOURCES.jpl.cad, {
    'date-min': 'now',
    'date-max': `+${query.days ?? 14}`,
    'dist-max': query.distMaxAu ?? 0.05,
    sort: 'date',
  });
  const raw = await getJson(url, { ...query, timeoutMs: query.timeoutMs ?? 40_000 }) as { fields?: string[]; data?: unknown[][] };
  const fields = raw.fields ?? [];
  const ix = (name: string) => fields.indexOf(name);
  const now = nowOf(query), out: CloseApproach[] = [];
  for (const row of raw.data ?? []) {
    const stamp = String(row[ix('cd')] ?? '');
    const m = /^(\d{4})-(\w{3})-(\d\d) (\d\d):(\d\d)/.exec(stamp);
    if (!m) continue;
    const month = MONTH[m[2]!];
    if (month == null) continue;
    const t = Date.UTC(+m[1]!, month, +m[3]!, +m[4]!, +m[5]!) - 69e3;
    if (t < now - 3600e3) continue;
    const designation = String(row[ix('des')] ?? '');
    out.push(compact({
      id: `jpl:${designation.replace(/\s/g, '-')}`,
      t,
      basis: 'estimated',
      citation: CITATIONS.jpl,
      designation,
      distAu: Number(row[ix('dist')]),
      absMag: Number(row[ix('h')]) || undefined,
      relSpeedKms: Number(row[ix('v_rel')]) || undefined,
      uncertainty: row[ix('t_sigma_f')] == null ? undefined : String(row[ix('t_sigma_f')]),
    }));
  }
  return out;
}

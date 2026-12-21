import { CITATIONS, SOURCES, withQuery } from '../catalog.js';
import { getJson, nowOf } from '../http.js';
import { compact } from '../parse.js';
import type { FeedIo } from '../types/record.js';
import type { OrbitalElements } from '../types/science.js';

export interface CelestrakQuery extends FeedIo {
  groups?: string[];
  maxAgeMs?: number;
}

function epochOf(value: unknown): number | undefined {
  const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):([\d.]+)/.exec(String(value ?? ''));
  if (!m) return undefined;
  return Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +m[4]!, +m[5]!) + +m[6]! * 1000;
}

export async function celestrakElements(query: CelestrakQuery = {}): Promise<OrbitalElements[]> {
  const now = nowOf(query);
  const groups = query.groups ?? ['stations', 'visual'];
  const maxAge = query.maxAgeMs ?? 5 * 864e5;
  const seen = new Set<number>(), out: OrbitalElements[] = [];
  for (const group of groups) {
    const url = withQuery(SOURCES.celestrak.gp, { GROUP: group, FORMAT: 'json' });
    const rows = await getJson(url, { ...query, timeoutMs: query.timeoutMs ?? 40_000 });
    if (!Array.isArray(rows)) continue;
    for (const row of rows as Record<string, unknown>[]) {
      const norad = Number(row.NORAD_CAT_ID);
      const epoch = epochOf(row.EPOCH);
      if (!Number.isFinite(norad) || seen.has(norad) || epoch == null || now - epoch > maxAge) continue;
      seen.add(norad);
      out.push(compact({
        id: `celestrak:${norad}`,
        t: epoch,
        basis: 'estimated',
        citation: CITATIONS.celestrak,
        norad,
        name: String(row.OBJECT_NAME ?? norad),
        epoch,
        meanMotion: Number(row.MEAN_MOTION),
        eccentricity: Number(row.ECCENTRICITY),
        inclinationDeg: Number(row.INCLINATION),
        raanDeg: Number(row.RA_OF_ASC_NODE),
        argPerigeeDeg: Number(row.ARG_OF_PERICENTER),
        meanAnomalyDeg: Number(row.MEAN_ANOMALY),
        bstar: Number(row.BSTAR),
        raw: row,
      }));
    }
  }
  return out;
}

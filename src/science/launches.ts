import { CITATIONS, SOURCES, withQuery } from '../catalog.js';
import { getJson, nowOf } from '../http.js';
import { compact, ts } from '../parse.js';
import type { FeedIo } from '../types/record.js';
import type { RecordMeta } from '../types/record.js';

export interface Launch extends RecordMeta {
  name: string;
  status?: string;
  pad?: string;
  lat?: number;
  lon?: number;
  windowStart?: number;
  windowEnd?: number;
  url?: string;
}

export interface LaunchQuery extends FeedIo {
  limit?: number;
}

export async function upcomingLaunches(query: LaunchQuery = {}): Promise<Launch[]> {
  const url = withQuery(SOURCES.launchLibrary.upcoming, { limit: query.limit ?? 30, mode: 'normal' });
  const raw = await getJson(url, { ...query, timeoutMs: query.timeoutMs ?? 40_000 }) as { results?: Record<string, unknown>[] };
  const now = nowOf(query), out: Launch[] = [];
  for (const row of raw.results ?? []) {
    const pad = row.pad as { name?: string; latitude?: string | number; longitude?: string | number } | undefined;
    const t = ts(row.net) ?? ts(row.window_start) ?? now;
    out.push(compact({
      id: `launch:${row.id}`,
      t,
      basis: 'scheduled',
      citation: CITATIONS.launchLibrary,
      name: String(row.name ?? row.id),
      status: (row.status as { name?: string } | undefined)?.name,
      pad: pad?.name,
      lat: pad?.latitude == null ? undefined : Number(pad.latitude),
      lon: pad?.longitude == null ? undefined : Number(pad.longitude),
      windowStart: ts(row.window_start),
      windowEnd: ts(row.window_end),
      url: typeof row.url === 'string' ? row.url : undefined,
    }));
  }
  return out;
}

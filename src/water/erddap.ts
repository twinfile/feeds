import { SOURCES } from '../catalog.js';
import { getText } from '../http.js';
import { csv } from '../parse.js';
import type { FeedIo } from '../types/record.js';

export interface ErddapTableQuery extends FeedIo {
  dataset: string;
  columns: string[];
  since?: string;
  base?: string;
}

const encodeErddap = (q: string) => q.replace(/>/g, '%3E').replace(/</g, '%3C').replace(/"/g, '%22');

/** ERDDAP tabledap CSV: header row, units row, then data. */
export async function erddapTable(query: ErddapTableQuery): Promise<Record<string, string>[]> {
  const base = (query.base ?? SOURCES.cencoos.tabledap).replace(/\/$/, '');
  const keys = query.columns.join(',');
  const filter = query.since ? `${keys}&time>=${query.since}` : keys;
  const url = `${base}/${query.dataset}.csv?${encodeErddap(filter)}`;
  const text = await getText(url, { ...query, timeoutMs: query.timeoutMs ?? 40_000 });
  return csv(text).slice(1);
}

/** Last finite number in an ERDDAP column, walking newest rows first. */
export function lastFinite(rows: Record<string, string>[], key: string): { v: number; t: string } | undefined {
  for (let i = rows.length - 1; i >= 0; i--) {
    const raw = rows[i]?.[key], t = rows[i]?.time;
    if (!t || raw == null || raw === '' || raw === 'NaN') continue;
    const v = +raw;
    if (Number.isFinite(v)) return { v, t };
  }
}

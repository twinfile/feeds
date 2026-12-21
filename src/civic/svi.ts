import { csv } from '../parse.js';
import type { SviTract } from '../types/civic.js';
import type { FeedIo } from '../types/record.js';
import { fetchCdcSviCsv } from './census.js';

function parseNumber(raw: string | undefined): number {
  const trimmed = raw?.trim() ?? '';
  if (!trimmed) return 0;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : 0;
}

/** Parse CDC/ATSDR SVI tract rows from the US CSV. */
export function parseSviTracts(text: string): SviTract[] {
  const out: SviTract[] = [];
  for (const row of csv(text)) {
    const geoid = row.FIPS?.trim();
    if (!geoid) continue;
    out.push({
      geoid,
      state: row.ST_ABBR?.trim() ?? '',
      county: row.COUNTY?.trim() ?? '',
      location: row.LOCATION?.trim() ?? '',
      rplThemes: parseNumber(row.RPL_THEMES),
      rplTheme1: parseNumber(row.RPL_THEME1),
      rplTheme2: parseNumber(row.RPL_THEME2),
      rplTheme3: parseNumber(row.RPL_THEME3),
      rplTheme4: parseNumber(row.RPL_THEME4),
    });
  }
  return out;
}

/** CDC/ATSDR SVI 2022 US tract records. */
export async function sviTracts(io: FeedIo = {}): Promise<SviTract[]> {
  return parseSviTracts(await fetchCdcSviCsv(io));
}

import { CITATIONS, SOURCES, fill } from '../catalog.js';
import { getText, nowOf } from '../http.js';
import { compact } from '../parse.js';
import type { FeedIo } from '../types/record.js';
import type { AlertSeverity, WeatherAlert } from '../types/alerts.js';

export interface MetOfficeWarningsQuery extends FeedIo {
  region?: string;
}

function item(xml: string, tag: string): string | undefined {
  return xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i'))?.[1]?.replace(/<!\[CDATA\[|\]\]>/g, '').trim();
}

function severityOf(title: string): AlertSeverity {
  if (/red/i.test(title)) return 3;
  if (/amber/i.test(title)) return 2;
  return 1;
}

/** Met Office regional warning RSS. An empty channel means no warning is in force. */
export async function metOfficeWarnings(query: MetOfficeWarningsQuery = {}): Promise<WeatherAlert[]> {
  const region = query.region ?? 'se';
  const xml = await getText(fill(SOURCES.metoffice.warningsRss, { region }, false), query);
  const blocks = xml.match(/<item[\s\S]*?<\/item>/gi) ?? [];
  const now = nowOf(query), out: WeatherAlert[] = [];
  for (const block of blocks) {
    const title = item(block, 'title');
    if (!title) continue;
    const guid = item(block, 'guid') ?? title;
    const t = Date.parse(item(block, 'pubDate') ?? '') || now;
    out.push(compact({
      id: `metoffice:${guid.replace(/\W+/g, '-').slice(0, 80)}`,
      t,
      basis: 'observed',
      citation: CITATIONS.metoffice,
      event: title,
      headline: title,
      description: item(block, 'description'),
      area: region,
      severity: severityOf(title),
      url: item(block, 'link') ?? SOURCES.metoffice.warningsPage,
    }));
  }
  return out;
}

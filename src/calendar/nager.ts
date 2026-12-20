import { z } from 'zod';
import { CITATIONS, fill, SOURCES } from '../catalog.js';
import { FeedError } from '../error.js';
import { getJson } from '../http.js';
import { compact } from '../parse.js';
import type { FeedIo } from '../types/record.js';
import type { Holiday } from '../types/calendar.js';

const holidaySchema = z.object({
  date: z.string(),
  localName: z.string().optional(),
  name: z.string(),
  countryCode: z.string().optional(),
  global: z.boolean().optional(),
  counties: z.array(z.string()).nullable().optional(),
  types: z.array(z.string()).optional(),
}).passthrough();

const countrySchema = z.object({
  countryCode: z.string(),
  name: z.string().optional(),
}).passthrough();

export interface HolidaysQuery extends FeedIo {
  country: string;
  year: number;
  counties?: string[];
}

export async function fetchNagerCountries(io: FeedIo = {}): Promise<string[]> {
  const raw = await getJson(SOURCES.nager.countries, io);
  const parsed = z.array(countrySchema).safeParse(raw);
  if (!parsed.success) throw new FeedError('Nager available countries missing', 'nager');
  return parsed.data.map((row) => row.countryCode.toUpperCase()).sort((a, b) => a.localeCompare(b));
}

export async function fetchNagerHolidays(year: number, country: string, io: FeedIo = {}): Promise<unknown> {
  return getJson(fill(SOURCES.nager.holidays, { year, country: country.toUpperCase() }), io);
}

function applies(row: z.infer<typeof holidaySchema>, counties?: string[]): boolean {
  if (!counties?.length) return true;
  if (row.global && (row.types ?? []).includes('Public')) return true;
  return (row.counties ?? []).some((c) => counties.includes(c));
}

export async function holidays(query: HolidaysQuery): Promise<Holiday[]> {
  const raw = await fetchNagerHolidays(query.year, query.country, query);
  const parsed = z.array(holidaySchema).safeParse(raw);
  if (!parsed.success) throw new FeedError('Nager holidays payload missing', 'nager');
  const country = query.country.toUpperCase();
  return parsed.data.filter((row) => applies(row, query.counties)).map((row) => compact({
    id: `nager:${country}:${row.date}:${row.localName || row.name}`,
    t: Date.parse(`${row.date}T00:00:00Z`),
    basis: 'scheduled',
    citation: CITATIONS.nager,
    date: row.date,
    name: row.name,
    localName: row.localName,
    country,
    global: row.global === true,
    counties: row.counties ?? [],
    types: row.types ?? [],
  }));
}

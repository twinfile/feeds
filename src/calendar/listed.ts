import { CITATIONS } from '../catalog.js';
import { FeedError } from '../error.js';
import { compact } from '../parse.js';
import type { Holiday } from '../types/calendar.js';
import type { Citation } from '../types/record.js';

export interface ListedHolidaysQuery {
  country: string;
  year?: number;
}

type ListedDay = { date: string; title: string; end?: string; expected?: boolean };

/** UAE public holidays. Nager.Date does not publish AE. Islamic dates follow moon sighting. */
const AE: ListedDay[] = [
  { date: '2026-01-01', title: "New Year's Day" },
  { date: '2026-03-19', title: 'Eid Al Fitr', end: '2026-03-22' },
  { date: '2026-05-26', title: 'Arafah Day and Eid Al Adha', end: '2026-05-29' },
  { date: '2026-06-15', title: 'Hijri New Year' },
  { date: '2026-08-28', title: "Prophet's Birthday" },
  { date: '2026-12-02', title: 'National Day', end: '2026-12-03' },
  { date: '2027-01-01', title: "New Year's Day" },
  { date: '2027-03-09', title: 'Eid Al Fitr', end: '2027-03-12', expected: true },
  { date: '2027-05-15', title: 'Arafah Day and Eid Al Adha', end: '2027-05-18', expected: true },
  { date: '2027-06-06', title: 'Hijri New Year', expected: true },
  { date: '2027-08-14', title: "Prophet's Birthday", expected: true },
  { date: '2027-12-02', title: 'National Day', end: '2027-12-03' },
];

/** Gazetted holidays for Central Government offices in Delhi. Nager.Date does not publish IN. */
const IN: ListedDay[] = [
  { date: '2026-01-26', title: 'Republic Day' },
  { date: '2026-03-04', title: 'Holi' },
  { date: '2026-03-21', title: 'Id-ul-Fitr' },
  { date: '2026-03-26', title: 'Ram Navami' },
  { date: '2026-03-31', title: 'Mahavir Jayanti' },
  { date: '2026-04-03', title: 'Good Friday' },
  { date: '2026-05-01', title: 'Buddha Purnima' },
  { date: '2026-05-27', title: 'Id-ul-Zuha' },
  { date: '2026-06-26', title: 'Muharram' },
  { date: '2026-08-15', title: 'Independence Day' },
  { date: '2026-08-26', title: 'Milad-un-Nabi' },
  { date: '2026-09-04', title: 'Janmashtami' },
  { date: '2026-10-02', title: "Mahatma Gandhi's Birthday" },
  { date: '2026-10-20', title: 'Dussehra' },
  { date: '2026-11-08', title: 'Diwali' },
  { date: '2026-11-24', title: "Guru Nanak's Birthday" },
  { date: '2026-12-25', title: 'Christmas Day' },
  { date: '2027-01-26', title: 'Republic Day' },
  { date: '2027-03-10', title: 'Id-ul-Fitr' },
  { date: '2027-03-23', title: 'Holi' },
  { date: '2027-03-26', title: 'Good Friday' },
  { date: '2027-04-15', title: 'Ram Navami' },
  { date: '2027-04-19', title: 'Mahavir Jayanti' },
  { date: '2027-05-17', title: 'Id-ul-Zuha' },
  { date: '2027-05-20', title: 'Buddha Purnima' },
  { date: '2027-06-16', title: 'Muharram' },
  { date: '2027-08-15', title: 'Independence Day' },
  { date: '2027-08-15', title: 'Milad-un-Nabi' },
  { date: '2027-08-25', title: 'Janmashtami' },
  { date: '2027-10-02', title: "Mahatma Gandhi's Birthday" },
  { date: '2027-10-09', title: 'Dussehra' },
  { date: '2027-10-29', title: 'Diwali' },
  { date: '2027-11-14', title: "Guru Nanak's Birthday" },
  { date: '2027-12-25', title: 'Christmas Day' },
];

const LISTS: Record<string, { days: ListedDay[]; citation: Citation }> = {
  AE: { days: AE, citation: CITATIONS.uaeHolidays },
  IN: { days: IN, citation: CITATIONS.indiaHolidays },
};

/** Published holiday tables for countries Nager.Date does not cover. */
export function listedHolidays(query: ListedHolidaysQuery): Holiday[] {
  const country = query.country.toUpperCase();
  const list = LISTS[country];
  if (!list) throw new FeedError(`no listed holidays for ${country}`, 'listed-holidays');
  return list.days
    .filter((row) => query.year == null || row.date.startsWith(String(query.year)) || (row.end ?? '').startsWith(String(query.year)))
    .map((row) => compact({
      id: `listed:${country}:${row.date}:${row.title}`,
      t: Date.parse(`${row.date}T00:00:00Z`),
      basis: 'scheduled' as const,
      citation: list.citation,
      date: row.date,
      name: row.title,
      localName: row.title,
      country,
      global: true,
      counties: [],
      types: ['Public'],
      endDate: row.end,
      expected: row.expected,
    }));
}

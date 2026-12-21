import { SOURCES, fill } from '../catalog.js';
import { getText } from '../http.js';
import { csv } from '../parse.js';
import type { AirportSite } from '../types/air.js';
import type { FeedIo } from '../types/record.js';

export async function ourAirports(query: FeedIo = {}): Promise<Record<string, AirportSite>> {
  const rows = csv(await getText(SOURCES.ourAirports.airports, { ...query, timeoutMs: query.timeoutMs ?? 60_000 }));
  const out: Record<string, AirportSite> = {};
  for (const row of rows) {
    if (!row.type || !/^(large|medium)_airport$/.test(row.type) || !row.iata_code || !row.ident || row.ident.length !== 4) continue;
    const icao = row.icao_code || row.ident;
    out[icao] = {
      icao,
      iata: row.iata_code,
      city: (row.municipality ?? '').replace(/\s*\(.*/, '') || row.name || icao,
      lat: +Number(row.latitude_deg).toFixed(3),
      lon: +Number(row.longitude_deg).toFixed(3),
    };
  }
  return out;
}

export async function vrsAirlines(query: FeedIo = {}): Promise<Record<string, string>> {
  const rows = csv(await getText(SOURCES.vrs.airlines, query));
  return Object.fromEntries(rows.filter((row) => row.ICAO && /^[A-Z]{3}$/.test(row.ICAO)).map((row) => [row.ICAO!, row.Name ?? row.ICAO!]));
}

export async function vrsAirlineRoutes(query: FeedIo & { icao: string }): Promise<Record<string, string>> {
  const url = fill(SOURCES.vrs.routes, { letter: query.icao[0]!, icao: query.icao }, false);
  const rows = csv(await getText(url, query));
  return Object.fromEntries(rows.map((row) => [row.Callsign, row.AirportCodes]));
}

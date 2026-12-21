import { CITATIONS, SOURCES } from '../catalog.js';
import { getJson, nowOf } from '../http.js';
import { compact, inBounds } from '../parse.js';
import type { Bounds, FeedIo } from '../types/record.js';
import type { PlatformObservation, PlatformReading } from '../types/sea.js';

export interface NeracoosQuery extends FeedIo {
  bounds?: Bounds;
  maxAgeMs?: number;
  skipIds?: RegExp;
}

function unit(u: string): string {
  return ({
    Meters: 'm', meter: 'm', meters: 'm', hPa: 'hPa', mbar: 'hPa', millibars: 'hPa',
    celsius: '°C', degrees: '°', degrees_true: '°', angular_degrees: '°',
    'm/s': 'm/s', 'm.s-1': 'm/s', 'm s-1': 'm/s', seconds: 's', second: 's', percent: '%',
  } as Record<string, string>)[u] ?? u ?? '';
}

export async function neracoosPlatforms(query: NeracoosQuery = {}): Promise<PlatformObservation[]> {
  const raw = await getJson(SOURCES.neracoos.platforms, { ...query, timeoutMs: query.timeoutMs ?? 40_000, maxBytes: query.maxBytes ?? 60_000_000 }) as { features?: unknown[] };
  const now = nowOf(query), maxAge = query.maxAgeMs ?? 8 * 3600e3;
  const skip = query.skipIds ?? (SOURCES.neracoos.skipIds ? new RegExp(SOURCES.neracoos.skipIds) : /$^/);
  const out: PlatformObservation[] = [];
  for (const feature of raw.features ?? []) {
    const f = feature as { id?: string; geometry?: { coordinates?: number[] }; properties?: Record<string, unknown> };
    const g = f.geometry?.coordinates, p = f.properties;
    if (!g || !p || !f.id || skip.test(f.id)) continue;
    const [lon, lat] = g;
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    if (query.bounds && !inBounds(lat!, lon!, query.bounds)) continue;
    const fresh = ((p.readings as Record<string, unknown>[]) ?? []).filter((x) => {
      const t = Date.parse(String(x.time ?? ''));
      return x.value != null && x.time && x.type !== 'Forecast' && now - t < maxAge && t <= now + 600e3;
    }).sort((a, b) => Number(a.depth ?? 0) - Number(b.depth ?? 0));
    const seen = new Set<string>(), readings: PlatformReading[] = [];
    let t = 0;
    for (const x of fresh) {
      const dataType = x.data_type as { long_name?: string; units?: string } | undefined;
      const name = String(dataType?.long_name ?? '');
      if (!name || seen.has(name)) continue;
      seen.add(name);
      const cms = x.dataset === 'A01_surface_currents' && x.variable === 'current_speed';
      const degC = dataType?.units === 'F' && x.dataset === 'SLL-rainsford';
      if (dataType?.units === 'F' && !degC) continue;
      readings.push({
        name: name + (x.depth ? ` at ${x.depth} m` : ''),
        value: cms ? Number(x.value) / 100 : Number(x.value),
        unit: degC ? '°C' : unit(String(dataType?.units ?? '')),
        depth: x.depth == null ? undefined : Number(x.depth),
      });
      t = Math.max(t, Date.parse(String(x.time)));
    }
    if (!readings.length) continue;
    const attribution = ((p.attribution as { program?: { name?: string } }[]) ?? [])[0]?.program?.name;
    out.push(compact({
      id: `neracoos:${f.id}`,
      t,
      basis: 'observed',
      citation: CITATIONS.neracoos,
      station: f.id,
      name: String(p.station_name || f.id),
      lat: lat!,
      lon: lon!,
      attribution,
      readings: readings.slice(0, 12),
    }));
  }
  return out;
}

import { CITATIONS, SOURCES, fill, withQuery } from '../catalog.js';
import { getJson, nowOf } from '../http.js';
import { compact, inBounds, ts } from '../parse.js';
import type { Bounds, FeedIo } from '../types/record.js';
import type { WildlifeObservation } from '../types/science.js';

const FIELDS = '(id:!t,quality_grade:!t,time_observed_at:!t,location:!t,obscured:!t,uri:!t,taxon:(name:!t,preferred_common_name:!t,iconic_taxon_name:!t,threatened:!t),photos:(url:!t,license_code:!t))';
const GROUP: Record<string, string> = {
  Aves: 'Bird', Mammalia: 'Mammal', Reptilia: 'Reptile', Amphibia: 'Amphibian', Actinopterygii: 'Fish',
  Insecta: 'Insect', Arachnida: 'Spider', Mollusca: 'Mollusk', Plantae: 'Plant', Fungi: 'Fungus',
  Animalia: 'Animal', Chromista: 'Seaweed', Protozoa: 'Slime mold',
};

export interface WildlifeQuery extends FeedIo {
  bounds: Bounds;
  days?: number;
  maxAgeMs?: number;
}

function ymd(t: number): string {
  return new Date(t).toISOString().slice(0, 10);
}

function parseRows(raw: unknown, query: WildlifeQuery, now: number, maxAge: number): WildlifeObservation[] {
  const body = raw as { results?: Record<string, unknown>[] };
  const out: WildlifeObservation[] = [];
  for (const o of body.results ?? []) {
    const taxon = o.taxon as Record<string, unknown> | undefined;
    const t = ts(o.time_observed_at);
    const [lat, lon] = String(o.location ?? '').split(',').map(Number);
    if (!t || !taxon || lat == null || lon == null || !Number.isFinite(lat) || !Number.isFinite(lon) || !inBounds(lat, lon, query.bounds)) continue;
    if (now - t > maxAge || t > now + 36e5) continue;
    const photos = Array.isArray(o.photos) ? o.photos as { url?: string; license_code?: string }[] : [];
    const photo = photos.find((p) => p.license_code === 'cc0');
    const group = GROUP[String(taxon.iconic_taxon_name ?? '')] ?? 'Living thing';
    out.push(compact({
      id: `inaturalist:${o.id}`,
      t,
      basis: 'observed',
      citation: CITATIONS.inaturalist,
      name: String(taxon.preferred_common_name ?? taxon.name ?? o.id),
      species: taxon.name ? String(taxon.name) : undefined,
      group,
      lat,
      lon,
      obscured: Boolean(o.obscured) || undefined,
      quality: o.quality_grade ? String(o.quality_grade) : undefined,
      threatened: Boolean(taxon.threatened) || undefined,
      image: photo?.url ? String(photo.url).replace('/square.', '/medium.') : undefined,
      url: fill(SOURCES.inaturalist.observationPage, { id: String(o.id) }, false),
    }));
  }
  return out;
}

export async function inaturalistObservations(query: WildlifeQuery): Promise<{ observations: WildlifeObservation[]; total: number }> {
  const now = nowOf(query);
  const days = query.days ?? 2;
  const maxAge = query.maxAgeMs ?? 50 * 36e5;
  const { south, west, north, east } = query.bounds;
  const base = {
    nelat: north, nelng: east, swlat: south, swlng: west,
    d1: ymd(now - days * 864e5), order_by: 'created_at', order: 'desc',
    captive: 'false', geo: 'true', without_taxon_id: 43584, quality_grade: 'research,needs_id', fields: FIELDS,
  };
  const animals = withQuery(SOURCES.inaturalist.observations, { ...base, per_page: 200, iconic_taxa: 'Aves,Mammalia,Reptilia,Amphibia,Actinopterygii,Mollusca,Animalia,Insecta,Arachnida' });
  const plants = withQuery(SOURCES.inaturalist.observations, { ...base, per_page: 80, iconic_taxa: 'Plantae,Fungi,Chromista,Protozoa' });
  const [a, b] = await Promise.all([
    getJson(animals, { ...query, timeoutMs: query.timeoutMs ?? 40_000 }) as Promise<{ results?: unknown[]; total_results?: number }>,
    getJson(plants, { ...query, timeoutMs: query.timeoutMs ?? 40_000 }) as Promise<{ results?: unknown[]; total_results?: number }>,
  ]);
  return {
    observations: [...parseRows(a, query, now, maxAge), ...parseRows(b, query, now, maxAge)],
    total: (a.total_results ?? 0) + (b.total_results ?? 0),
  };
}

import { z } from 'zod';
import { CAPABILITIES_RAW, TAGS_RAW } from './catalog-data.js';
import { SOURCES } from './catalog.js';
import { FeedError } from './error.js';
import type { Capability, CapabilityQuery, FeedKind, FeedTag, TagTaxonomy } from './types/capability.js';
import type { Basis } from './types/record.js';

const domainSchema = z.enum(['weather', 'air', 'water', 'alerts', 'hazards', 'space', 'radiation', 'calendar', 'transit']);
const timeSchema = z.enum(['past', 'present', 'future']);
const basisSchema = z.enum(['observed', 'estimated', 'scheduled', 'historical']);
const placeSchema = z.enum(['point', 'bounds', 'station', 'zones', 'areas', 'country', 'world']);
const kindSchema = z.enum(['capability', 'primitive']);
const tagSchema = z.union([domainSchema, timeSchema, placeSchema]);

const tagsSchema = z.object({
  domain: z.array(domainSchema).min(1),
  time: z.array(timeSchema).min(1),
  basis: z.array(basisSchema).min(1),
  place: z.array(placeSchema).min(1),
  kind: z.array(kindSchema).min(1),
});

const capabilitySchema = z.object({
  id: z.string().min(1),
  kind: kindSchema,
  fn: z.string().min(1),
  name: z.string().min(1),
  tags: z.array(tagSchema).min(1),
  basis: z.array(basisSchema).min(1),
  providers: z.array(z.string().min(1)).min(1),
  returns: z.string().min(1),
  query: z.array(z.string()),
});

function loadTags(): TagTaxonomy {
  const parsed = tagsSchema.safeParse(TAGS_RAW);
  if (!parsed.success) throw new FeedError('data/tags.yml is missing or invalid', 'catalog');
  return parsed.data;
}

function providerIds(): Set<string> {
  return new Set([
    ...Object.keys(SOURCES),
    ...Object.values(SOURCES).map((row) => row.citation.provider),
  ]);
}

function loadCapabilities(tags: TagTaxonomy): Capability[] {
  const parsed = z.array(capabilitySchema).safeParse(CAPABILITIES_RAW);
  if (!parsed.success) throw new FeedError('data/capabilities.yml is missing or invalid', 'catalog');
  const allowed = new Set<string>([...tags.domain, ...tags.time, ...tags.place]);
  const providers = providerIds();
  const seen = new Set<string>();
  for (const row of parsed.data) {
    if (seen.has(row.id)) throw new FeedError(`duplicate capability ${row.id}`, 'catalog');
    seen.add(row.id);
    for (const tag of row.tags) {
      if (!allowed.has(tag)) throw new FeedError(`capability ${row.id} uses unknown tag ${tag}`, 'catalog');
    }
    for (const basis of row.basis) {
      if (!tags.basis.includes(basis as Basis)) throw new FeedError(`capability ${row.id} uses unknown basis ${basis}`, 'catalog');
    }
    for (const provider of row.providers) {
      if (!providers.has(provider)) throw new FeedError(`capability ${row.id} uses unknown provider ${provider}`, 'catalog');
    }
    if (!row.tags.some((tag) => tags.domain.includes(tag as TagTaxonomy['domain'][number]))) {
      throw new FeedError(`capability ${row.id} needs a domain tag`, 'catalog');
    }
    if (!row.tags.some((tag) => tags.time.includes(tag as TagTaxonomy['time'][number]))) {
      throw new FeedError(`capability ${row.id} needs a time tag`, 'catalog');
    }
  }
  return parsed.data;
}

export const TAGS = loadTags();
export const CAPABILITIES = loadCapabilities(TAGS);

export function listCapabilities(query: CapabilityQuery = {}): Capability[] {
  return CAPABILITIES.filter((row) => {
    if (query.kind && row.kind !== query.kind) return false;
    if (query.tags?.length && !query.tags.every((tag) => row.tags.includes(tag))) return false;
    return true;
  });
}

export function capabilityById(id: string): Capability | undefined {
  return CAPABILITIES.find((row) => row.id === id);
}

export type { Capability, CapabilityQuery, FeedKind, FeedTag, TagTaxonomy };

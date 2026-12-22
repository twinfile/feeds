import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { SnapshotLayer } from './layers.js';
import { bboxOf, timeRangeOf, type SnapshotCollection } from './geojson.js';

const PORTOLAN = 'https://schemas.portolan-sdi.org/portolan/v0.3.0/schema.json';

export interface PublishedLayer {
  layer: SnapshotLayer;
  collection: SnapshotCollection;
  parquetHref: string;
  bytes: number;
}

function writeJson(path: string, value: unknown): void {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

function mdLink(rel: string, href: string, title: string) {
  return { rel, href, type: 'text/markdown', title };
}

function collectionReadme(layer: SnapshotLayer, rows: number, parquetHref: string): string {
  return `# ${layer.title}

${layer.description}

${rows} rows in \`${parquetHref}\`. Filter on the \`bbox\` covering before reading geometry.

Licence: ${layer.attribution}. Credit: ${layer.attribution}.
`;
}

function collectionAgents(layer: SnapshotLayer, parquetHref: string): string {
  return `# ${layer.id}: agent guide

${layer.description}

Read \`${parquetHref}\` in place over HTTPS. Filter on \`bbox\`, then geometry.
Carry the citation columns into any map or result. Credit: ${layer.attribution}.
`;
}

export function writeCollection(dir: string, published: PublishedLayer, updated: string, baseUrl: string): void {
  const { layer, collection, parquetHref, bytes } = published;
  mkdirSync(dir, { recursive: true });
  const bbox = bboxOf(collection.features);
  const interval = timeRangeOf(collection.features);
  writeJson(join(dir, 'collection.json'), {
    type: 'Collection',
    stac_version: '1.1.0',
    stac_extensions: [PORTOLAN],
    id: layer.id,
    title: layer.title,
    description: layer.description,
    license: layer.license,
    updated,
    providers: [
      { name: layer.producer, url: layer.producerUrl, roles: ['producer', 'licensor'] },
      { name: 'twinfile feeds', url: baseUrl, roles: ['processor', 'host'] },
    ],
    extent: {
      spatial: { bbox: [bbox] },
      temporal: { interval: [interval ?? [updated, updated]] },
    },
    assets: {
      data: {
        href: parquetHref,
        type: 'application/vnd.apache.parquet',
        title: layer.title,
        roles: ['data'],
        'file:size': bytes,
      },
    },
    links: [
      { rel: 'root', href: '../catalog.json', type: 'application/json' },
      { rel: 'parent', href: '../catalog.json', type: 'application/json' },
      mdLink('describedby', './README.md', `${layer.title}: README`),
      mdLink('agents', './AGENTS.md', `${layer.title}: agent guide`),
      { rel: 'license', href: layer.licenseHref, type: 'text/html', title: layer.attribution },
    ],
  });
  writeFileSync(join(dir, 'README.md'), collectionReadme(layer, collection.features.length, parquetHref));
  writeFileSync(join(dir, 'AGENTS.md'), collectionAgents(layer, parquetHref));
}

export function writeRoot(dir: string, published: PublishedLayer[], updated: string, baseUrl: string): void {
  mkdirSync(dir, { recursive: true });
  const title = 'twinfile feeds';
  const description = 'Live public sensor snapshots from @twinfile/feeds as GeoParquet: USGS earthquakes, FIRMS fire detections, NWS alerts, AirNow monitors, Safecast radiation, and USGS water gauges.';
  writeJson(join(dir, 'catalog.json'), {
    type: 'Catalog',
    stac_version: '1.1.0',
    stac_extensions: [PORTOLAN],
    id: 'twinfile-feeds',
    title,
    description,
    updated,
    links: [
      { rel: 'self', href: `${baseUrl.replace(/\/$/, '')}/catalog/catalog.json`, type: 'application/json' },
      { rel: 'root', href: './catalog.json', type: 'application/json' },
      ...published.map((item) => ({
        rel: 'child',
        href: `./${item.layer.id}/collection.json`,
        type: 'application/json',
        title: item.layer.title,
      })),
      mdLink('describedby', './README.md', `${title}: README`),
      mdLink('agents', './AGENTS.md', `${title}: agent guide`),
      { rel: 'license', href: './README.md', type: 'text/markdown', title: 'Each collection states its own licence' },
    ],
  });
  const rows = published.map((item) => `| ${item.layer.title} | ${item.collection.features.length} | ${item.layer.attribution} |`).join('\n');
  writeFileSync(join(dir, 'README.md'), `# ${title}

${description}

| Collection | Rows | Credit |
| --- | --- | --- |
${rows}

Import \`${baseUrl.replace(/\/$/, '')}/catalog/catalog.json\` as a STAC catalog.
`);
  writeFileSync(join(dir, 'AGENTS.md'), `# twinfile-feeds: agent guide

Each child is a live snapshot. Read the collection AGENTS.md, then the GeoParquet asset.

- Filter on \`bbox\` before geometry.
- Carry citation columns and the collection credit into any result.
- Snapshots refresh with the Pages build. They are not a safety or evacuation source.
`);
}

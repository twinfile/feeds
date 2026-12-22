import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { FeedIo } from '../src/types/record.js';
import { loadEnv } from './env.js';
import { LAYERS, type SnapshotLayer } from './layers.js';
import { writeGeoParquet } from './parquet.js';
import { writeCollection, writeRoot, type PublishedLayer } from './stac.js';

function repoRoot(start: string): string {
  let dir = start;
  while (!existsSync(join(dir, 'package.json'))) {
    const parent = dirname(dir);
    if (parent === dir) throw new Error('package.json not found');
    dir = parent;
  }
  return dir;
}

const root = repoRoot(dirname(fileURLToPath(import.meta.url)));

export interface SnapshotOptions {
  outDir: string;
  baseUrl?: string;
  io?: FeedIo;
  env?: NodeJS.ProcessEnv;
  layers?: SnapshotLayer[];
}

async function publishLayer(
  layer: SnapshotLayer,
  catalogDir: string,
  dataDir: string,
  io: FeedIo,
  env: NodeJS.ProcessEnv,
  baseUrl: string,
  updated: string,
): Promise<PublishedLayer> {
  const collection = await layer.load(io, env);
  const geojsonPath = join(dataDir, `${layer.id}.geojson`);
  const parquetPath = join(dataDir, `${layer.id}.parquet`);
  writeFileSync(geojsonPath, JSON.stringify(collection));
  await writeGeoParquet({
    geojsonPath,
    parquetPath,
    emptyColumns: layer.emptyColumns,
    rowCount: collection.features.length,
  });
  const published: PublishedLayer = {
    layer,
    collection,
    parquetHref: `../data/${layer.id}.parquet`,
    bytes: statSync(parquetPath).size,
  };
  writeCollection(join(catalogDir, layer.id), published, updated, baseUrl);
  return published;
}

/** Fetch the first-slice feeds, write GeoParquet, and emit a Portolan catalog. */
export async function runSnapshot(options: SnapshotOptions): Promise<PublishedLayer[]> {
  const env = options.env ?? process.env;
  loadEnv(join(root, '.env'), env);
  const outDir = options.outDir;
  const catalogDir = join(outDir, 'catalog');
  const dataDir = join(catalogDir, 'data');
  mkdirSync(dataDir, { recursive: true });
  const baseUrl = (options.baseUrl ?? env.TF_FEEDS_PAGES_URL ?? 'https://twinfile.github.io/feeds').replace(/\/$/, '');
  const updated = new Date().toISOString();
  const io = options.io ?? {};
  const published: PublishedLayer[] = [];
  for (const layer of options.layers ?? LAYERS) {
    published.push(await publishLayer(layer, catalogDir, dataDir, io, env, baseUrl, updated));
  }
  writeRoot(catalogDir, published, updated, baseUrl);
  return published;
}

function outDirFromArgv(argv: string[]): string {
  const flag = argv.indexOf('--out');
  if (flag >= 0 && argv[flag + 1]) return argv[flag + 1]!;
  return join(root, '_site');
}

const invoked = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (invoked) {
  const published = await runSnapshot({ outDir: outDirFromArgv(process.argv) });
  for (const item of published) {
    console.log(`${item.layer.id}: ${item.collection.features.length} rows`);
  }
}

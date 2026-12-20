import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (name) => parse(readFileSync(join(root, 'data', name), 'utf8'));
const body = `/** Generated from data/*.yml. Run \`yarn catalog\`. */
export const CATALOG_RAW = ${JSON.stringify(read('sources.yml'), null, 2)} as const;
export const TAGS_RAW = ${JSON.stringify(read('tags.yml'), null, 2)} as const;
export const CAPABILITIES_RAW = ${JSON.stringify(read('capabilities.yml'), null, 2)} as const;
`;
writeFileSync(join(root, 'src/catalog-data.ts'), body);

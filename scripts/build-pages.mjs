import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = join(root, '_site');

rmSync(site, { recursive: true, force: true });
mkdirSync(site);
cpSync(join(root, 'docs/index.html'), join(site, 'index.html'));
writeFileSync(join(site, '.nojekyll'), '');

await build({
  absWorkingDir: root,
  entryPoints: ['docs/app.mjs'],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  outfile: join(site, 'app.js'),
  logLevel: 'info',
});

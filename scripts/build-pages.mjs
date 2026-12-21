import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { snapshotTiles } from '../docs/tiles.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = join(root, '_site');
const openMapsDist = join(root, 'node_modules/maplibre-gl/dist');
const vendor = join(site, 'vendor/open-maps');

rmSync(site, { recursive: true, force: true });
mkdirSync(vendor, { recursive: true });
writeFileSync(join(site, '.nojekyll'), '');

const page = readFileSync(join(root, 'docs/index.html'), 'utf8').replace(
  '<script type="module" src="./app.js"></script>',
  `<script type="importmap">
{
  "imports": {
    "maplibre-gl": "./vendor/open-maps/maplibre-gl.mjs"
  }
}
</script>
<script type="module" src="./app.js"></script>`,
);
writeFileSync(join(site, 'index.html'), page);

await build({
  absWorkingDir: root,
  entryPoints: ['docs/app.mjs'],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  outfile: join(site, 'app.js'),
  loader: { '.css': 'css' },
  external: [
    '@maptiler/sdk',
    '@protomaps/basemaps',
    'mapbox-gl',
    'mapbox-gl/dist/mapbox-gl.css',
    'maplibre-gl',
  ],
  plugins: [{
    name: 'waystone-open-maps-css',
    setup(build) {
      build.onResolve({ filter: /^maplibre-gl\/dist\/maplibre-gl\.css$/ }, () => ({
        path: join(openMapsDist, 'maplibre-gl.css'),
      }));
    },
  }],
  logLevel: 'info',
});

for (const file of ['maplibre-gl.mjs', 'maplibre-gl-worker.mjs', 'maplibre-gl-shared.mjs']) {
  copyFileSync(join(openMapsDist, file), join(vendor, file));
}

writeFileSync(join(site, 'snapshot.json'), JSON.stringify(await snapshotTiles()));

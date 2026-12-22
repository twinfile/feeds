import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadEnv, secret } from '../snapshot/env.ts';
import { LAYERS } from '../snapshot/layers.ts';
import { parquetRowCount } from '../snapshot/parquet.ts';
import { runSnapshot } from '../snapshot/run.ts';
import { mockIo, NOW } from './mock.ts';

const fixture = (name: string) => readFileSync(join(import.meta.dirname, 'fixtures', name), 'utf8');

describe('snapshot env', () => {
  it('keeps existing variables and ignores blanks', () => {
    const dir = mkdtempSync(join(tmpdir(), 'feeds-env-'));
    const path = join(dir, '.env');
    writeFileSync(path, 'USGS_API_KEY=from-file\nTF_FEEDS_PAGES_URL=https://example.test\nBLANK=\n');
    const env: NodeJS.ProcessEnv = { USGS_API_KEY: 'keep' };
    loadEnv(path, env);
    expect(env.USGS_API_KEY).toBe('keep');
    expect(env.TF_FEEDS_PAGES_URL).toBe('https://example.test');
    expect(env.BLANK).toBeUndefined();
    expect(secret('USGS_API_KEY', { USGS_API_KEY: '  ' })).toBeUndefined();
  });
});

describe('feed snapshot', () => {
  it('writes GeoParquet and a Portolan catalog from mocked feeds', async () => {
    const outDir = mkdtempSync(join(tmpdir(), 'feeds-snapshot-'));
    const io = mockIo({
      'all_day.geojson': JSON.parse(fixture('usgs-near.json')),
      'firms.modaps': fixture('firms.csv'),
      'alerts/active': {
        features: [
          ...(JSON.parse(fixture('nws-alerts.json')) as { features: unknown[] }).features,
          {
            geometry: null,
            properties: {
              id: 'urn:oid:zone',
              event: 'Rip Current Statement',
              status: 'Actual',
              messageType: 'Alert',
              severity: 'Moderate',
              certainty: 'Likely',
              areaDesc: 'Coastal Volusia',
              sent: '2026-12-20T17:00:00Z',
              expires: '2026-12-21T04:00:00Z',
              affectedZones: ['https://api.weather.gov/zones/forecast/FLZ141'],
            },
          },
        ],
      },
      'zones/forecast/FLZ141': {
        type: 'Feature',
        geometry: { type: 'Polygon', coordinates: [[[-81.0, 29.0], [-80.9, 29.0], [-80.9, 29.2], [-81.0, 29.2], [-81.0, 29.0]]] },
      },
      'monitoring_site_locations.dat': '840470654002|PM2.5|4002|Siskin Dr|Active|TN5|Agency|R4|35.051006|-85.292867',
      'HourlyData_': '12/20/26|17:00|470654002|Siskin Dr|-5|PM2.5|UG/M3|7.5|Agency',
      'api.safecast.org': [{ id: 1, device_id: 9, latitude: 35.05, longitude: -85.3, value: 22, unit: 'cpm', captured_at: '2026-12-19T12:00:00Z' }],
      'latest-continuous': { features: [{ properties: { monitoring_location_id: 'USGS-03568500', parameter_code: '00060', time: '2026-12-20T17:00:00Z', value: '100' }, geometry: { coordinates: [-85.3, 35.05] } }] },
      'monitoring-locations': { features: [{ id: 'USGS-03568500', properties: { monitoring_location_name: 'South Chickamauga Creek', site_type: 'Stream' } }] },
    });
    const published = await runSnapshot({
      outDir,
      baseUrl: 'https://twinfile.github.io/feeds',
      io: { ...io, now: () => NOW },
      env: {},
      layers: LAYERS,
    });
    expect(published.map((item) => item.layer.id)).toEqual(LAYERS.map((layer) => layer.id));
    expect(published.find((item) => item.layer.id === 'earthquakes')?.collection.features).toHaveLength(1);
    expect(published.find((item) => item.layer.id === 'alerts-active')?.collection.features).toHaveLength(2);
    expect(published.find((item) => item.layer.id === 'alerts-active')?.collection.features[0]?.geometry.type).toBe('Polygon');
    const catalog = JSON.parse(readFileSync(join(outDir, 'catalog/catalog.json'), 'utf8')) as { links: { rel: string; title?: string }[] };
    expect(catalog.links.filter((link) => link.rel === 'child')).toHaveLength(LAYERS.length);
    expect(catalog.links.some((link) => link.rel === 'agents')).toBe(true);
    const quakes = join(outDir, 'catalog/data/earthquakes.parquet');
    expect(await parquetRowCount(quakes)).toBe(1);
  });
});

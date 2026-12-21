import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { earthquakes, fires, parseFirmsCsv, parseQuakes, spaceWeather, usgsFdsnUrl } from '../src/index.ts';
import { mockIo, NOW } from './mock.ts';

const here = dirname(fileURLToPath(import.meta.url));
const fixture = (name: string) => JSON.parse(readFileSync(join(here, 'fixtures', name), 'utf8')) as unknown;
const text = (name: string) => readFileSync(join(here, 'fixtures', name), 'utf8');
const at = { lat: 35.0456, lon: -85.3097 };
const bounds = { south: 34.96, west: -85.5, north: 35.18, east: -85.12 };

describe('earthquakes', () => {
  it('parses USGS geojson', () => {
    const rows = parseQuakes(fixture('usgs-near.json'), NOW);
    expect(rows[0]).toMatchObject({ mag: 2.6, lat: 35.12, lon: -85.2, depthKm: 8.1, citation: { provider: 'usgs' } });
  });

  it('starts FDSN paging at offset 1', () => {
    expect(usgsFdsnUrl({ start: '2026-12-06', at, radiusKm: 400, limit: 100 })).toContain('offset=1');
    expect(usgsFdsnUrl({ start: '2026-12-06', offset: 0 })).toContain('offset=1');
  });

  it('keeps nearby quakes and distant significant ones', async () => {
    const rows = await earthquakes({
      at,
      ...mockIo({
        'fdsnws/event/1/query': fixture('usgs-near.json'),
        'significant_week.geojson': fixture('usgs-significant.json'),
      }),
    });
    expect(rows.map((q) => q.id)).toEqual(['usgs:us7000abcd', 'usgs:us7000big']);
  });
});

describe('fires', () => {
  it('clips FIRMS rows to bounds and drops low confidence', () => {
    const rows = parseFirmsCsv(text('firms.csv'), { bounds }, NOW);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ lat: 35.05, lon: -85.3, frpMw: 62.4, dayNight: 'day', citation: { provider: 'firms' } });
  });

  it('merges the USA CSV feeds', async () => {
    const rows = await fires({
      bounds,
      ...mockIo({
        'J1_VIIRS': text('firms.csv'),
        'J2_VIIRS': '',
        'MODIS_C6_1': '',
      }),
    });
    expect(rows).toHaveLength(1);
  });

  it('reads world FIRMS files when region is world', async () => {
    const rows = await fires({
      region: 'world',
      bounds,
      ...mockIo({
        'Global_24h': text('firms.csv'),
      }),
    });
    expect(rows).toHaveLength(1);
  });
});

describe('spaceWeather', () => {
  it('samples Kp and the auroral oval at the city', async () => {
    const rec = await spaceWeather({
      at,
      ...mockIo({
        'noaa-planetary-k-index-forecast.json': fixture('swpc-kp.json'),
        'ovation_aurora_latest.json': fixture('swpc-ovation.json'),
        'xray-flares-latest.json': [{ current_class: 'C1.2', max_class: 'M5.1', max_time: '2026-12-20T12:00:00Z', begin_time: '2026-12-20T11:40:00Z', end_time: '2026-12-20T12:20:00Z' }],
        'solar-wind-speed.json': [{ proton_speed: 420 }],
        'solar-wind-mag-field.json': [{ bz_gsm: -4.2 }],
        'noaa-scales.json': { '0': { R: { Scale: '1' }, S: { Scale: '0' }, G: { Scale: '2' } } },
      }),
    });
    expect(rec.kp).toBe(5.3);
    expect(rec.kpSeries?.at(-1)).toBe(5.3);
    expect(rec.kpPeakNext36h).toBe(7.3);
    expect(rec.probabilityOverhead).toBe(12);
    expect(rec.probabilityNorth).toBe(41);
    expect(rec.scales).toEqual({ R: 1, S: 0, G: 2 });
    expect(rec.citation.provider).toBe('swpc');
  });
});

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { CAPABILITIES_RAW, CATALOG_RAW, TAGS_RAW } from '../src/catalog-data.ts';
import { weatherForecast, weatherNow } from '../src/index.ts';
import { sparkPath } from '../docs/spark.mjs';
import { tileFrom } from '../docs/reading.mjs';
import { mockIo } from './mock.ts';

const here = dirname(fileURLToPath(import.meta.url));
const fixture = (name: string) => JSON.parse(readFileSync(join(here, 'fixtures', name), 'utf8')) as unknown;
const at = { lat: 35.0456, lon: -85.3097 };

describe('github page livetile', () => {
  it('keeps data YAML and the generated catalog in sync', () => {
    expect(CATALOG_RAW).toEqual(parse(readFileSync(join(here, '../data/sources.yml'), 'utf8')));
    expect(TAGS_RAW).toEqual(parse(readFileSync(join(here, '../data/tags.yml'), 'utf8')));
    expect(CAPABILITIES_RAW).toEqual(parse(readFileSync(join(here, '../data/capabilities.yml'), 'utf8')));
  });

  it('keeps the widget layout of icon, value, and sparkline', () => {
    const html = readFileSync(join(here, '../docs/index.html'), 'utf8');
    expect(html).toContain('class="icon"');
    expect(html).toContain('class="value"');
    expect(html).toContain('id="spark"');
    expect(html).toContain('./app.js');
  });

  it('draws a sparkline path across the series', () => {
    const spark = sparkPath([6, 8, 7, 9], 168, 36, 3);
    expect(spark.d.startsWith('M')).toBe(true);
    expect(spark.d.includes('L')).toBe(true);
    expect(spark.last).toHaveLength(2);
    expect(spark.min).toBe(6);
    expect(spark.max).toBe(9);
  });

  it('places the KCHA station reading on the tile with an hourly series', async () => {
    const io = mockIo({
      'stations/KCHA/observations/latest': fixture('nws-kcha.json'),
      'metar?ids=KCHA': fixture('metar-kcha.json'),
      'api.open-meteo.com': (url: string) => (url.includes('hourly=') ? fixture('open-meteo-forecast.json') : fixture('open-meteo-current.json')),
    });
    const now = await weatherNow({ at, tz: 'America/New_York', station: 'KCHA', ...io });
    const forecast = await weatherForecast({ at, tz: 'America/New_York', hours: 12, ...io });
    const tile = tileFrom(now, forecast);
    expect(tile.station).toBe('KCHA');
    expect(tile.value).toBe(8.3);
    expect(tile.unit).toBe('°C');
    expect(tile.series[0]).toBe(8.3);
    expect(tile.series.length).toBeGreaterThan(1);
    expect(tile.wx).toBeTruthy();
  });
});

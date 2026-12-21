import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { CAPABILITIES_RAW, CATALOG_RAW, TAGS_RAW } from '../src/catalog-data.ts';
import { listCapabilities, weatherForecast, weatherNow } from '../src/index.ts';
import { barRects, sparkPath } from '../docs/spark.mjs';
import { radarFrame } from '../docs/viz.mjs';
import { alertKind, alertKindFromTile, alertKindTile, alertKindsFor, alertsOfKind } from '../docs/alerts.mjs';
import { CITY_TILES, cardHasData, nextRandomTile, tileVisible, TILES } from '../docs/tiles.mjs';
import { CITY_IDS, CITIES, clockAxis, clockTips, tileFrom } from '../docs/reading.mjs';
import { TILE_SCOPE, flowArrow, regionBbox, resolveTileRegion, tileRegion } from '../docs/region.mjs';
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

  it('keeps the widget layout of value, bars, city tabs, and a Waystone map', () => {
    const html = readFileSync(join(here, '../docs/index.html'), 'utf8');
    expect(html).toContain('id="sheet"');
    expect(html).toContain('id="tile-footer"');
    expect(html).toContain('<footer id="tile-footer">');
    expect(html).toContain('#tile-footer {\n    position: fixed;\n    left: 0;\n    right: 0;');
    expect(html).toContain('justify-content: center');
    expect(html).toContain('./app.js');
    expect(html).toContain('<ws-map');
    expect(html).toContain('provider="open-maps"');
    expect(html).toContain('translateY(calc(100% + 28px))');
    expect(html).toContain('.tile.is-open');
    expect(html).toContain('id="next-card"');
    expect(html).toContain('#next-card:hover');
    expect(html).toContain('class="value"');
    expect(html).toContain('class="spark"');
    expect(html).toContain('class="radar"');
    expect(html).toContain('<header>');
    expect(html).toContain('class="kind-icon"');
    expect(html).not.toContain('sheet-handle');
    expect(html).toContain('class="content"');
    expect(html).toContain('class="card-foot"');
    expect(html).toContain('.tile .content,\n  .tile .card-foot { border-top: 1px solid #dde1e8; }');
    expect(html).toContain('padding: 14px 16px;');
    expect(html).toContain('--card-h: 428px;');
    expect(html).toContain('height: var(--card-h);');
    expect(html).not.toContain('class="meter"');
    expect(html).not.toContain('scroll-snap-type: x mandatory');
    expect(html).not.toContain('.h3');
    expect(html).toContain('class="city-split"');
    expect(html).toContain('id="city-current"');
    expect(html).toContain('id="city-toggle"');
    expect(html).toContain('id="city-menu"');
    expect(html).toContain('class="alert-split"');
    expect(html).toContain('id="alert-current"');
    expect(html).toContain('id="alert-toggle"');
    expect(html).toContain('id="alert-menu"');
    expect(html).toContain('data-alert="flood"');
    expect(html).toContain('data-alert="marine"');
    expect(html).toContain('border-left: 1px solid #ffffff66');
    for (const id of CITY_IDS) expect(html).toContain(`data-city="${id}"`);
    const app = readFileSync(join(here, '../docs/app.mjs'), 'utf8');
    expect(app).toContain('cardHasData');
    expect(app).toContain('firstFilled');
    expect(app).toContain('setCityMenu');
    expect(app).toContain('setAlertMenu');
    expect(app).toContain('showAlertKind');
    expect(app).toContain("item.closest('li').hidden = selected");
    expect(app).toContain('@local-hosting/waystone/ui/elements-lite/register');
    expect(app).toContain('radarChart');
    expect(app).toContain('barChart');
    expect(app).toContain("removeAttribute('hidden')");
    expect(app).not.toContain('class="h3"');
    expect(app).not.toContain('h3-hex');
    expect(app).toContain('showRegionOnMap');
    expect(app).toContain('feed-h3');
    expect(app).toContain('nextRandomTile');
    expect(app).toContain('emergeSheet');
    expect(app).toContain("from 'lucide'");
    expect(app).toContain('createElement');
    expect(app).toContain('DOMAIN_ICON');
    expect(app).toContain('CloudSun');
    expect(app).toContain('TriangleAlert');
    expect(app).toContain('ChevronDown');
    expect(app).toContain('setKindIcon');
    expect(app).not.toContain("kindIcon.innerHTML");
    expect(html).not.toContain('M2.2 4.2 6 8l3.8-3.8');
    expect(app).toContain("getElementById('next-card')");
    const viz = readFileSync(join(here, '../docs/viz.mjs'), 'utf8');
    expect(viz).toContain("from 'd3'");
    expect(viz).toContain('geoEquirectangular');
    expect(viz).toContain('scaleBand');
    expect(viz).toContain(".attr('rx'");
    expect(viz).toContain(".attr('ry'");
    expect(viz).toContain('pointerenter');
    expect(html).toContain('preserveAspectRatio="xMidYMid meet"');
    expect(viz).toContain('chart-tip');
    expect(viz).toContain('axis-y');
    expect(viz).toContain('axis-x');
    expect(viz).toContain('#d1d5db');
    expect(viz).toContain('#9ca3af');
    expect(viz).toContain("'grid'");
    expect(viz).toContain('#e5e7eb');
    expect(viz).toContain('.padding(0.32)');
    expect(html).toContain('.spark .grid line');
    expect(app).toContain('data.axis');
    expect(app).toContain('data.tips');
    expect(html).toContain('class="chart-tip"');
    expect(app).toContain('showCityMap');
    expect(app).toContain('setBounds');
    expect(app).toContain('whenStyleReady');
    expect(app).toContain('resolveTileRegion');
    expect(app).toContain('showFlowOnMap');
    expect(app).toContain('feed-current');
    expect(app).toContain('revealSource');
    expect(app).toContain('is-source');
    expect(html).toContain('class="flip"');
    expect(html).toContain('class="flip-back"');
    expect(html).toContain('aria-label="Show source"');
    expect(html).toContain('<div class="content">\n      <button type="button" class="pill"');
    expect(html).not.toContain('class="head-top"');
    expect(html).toContain('.tile.is-source .flip { transform: rotateY(180deg); }');
    expect(html).not.toContain('<span class="cite">waiting</span></div>');
    expect(html).not.toContain('class="label"');
    expect(html).not.toContain('class="meta"');
    expect(app).not.toContain("querySelector('.label')");
    expect(app).not.toContain('maplibre');
    expect(html).toContain('<ws-map');
    const tiles = readFileSync(join(here, '../docs/tiles.mjs'), 'utf8');
    expect(tiles).toContain('towardDeg');
    expect(tiles).not.toContain('Toward ${');
    expect(tiles).toContain("id: 'alerts-flood'");
    expect(tiles).toContain("id: 'alerts-marine'");
    expect(tiles).toContain("id: 'alerts-other'");
    expect(tiles).toContain('CITY_TILES');
    expect(tiles).toContain('clockTips');
    expect(tiles).toContain('pastHourPairs');
  });

  it('labels hourly bars with the local day and hour', () => {
    const tz = 'America/New_York';
    const start = Date.parse('2026-12-20T02:00:00.000Z');
    const times = Array.from({ length: 24 }, (_, i) => start + i * 3600e3);
    const axis = clockAxis(times, tz, 23);
    const tips = clockTips(times, tz);
    expect(axis[0]).toBe('Sat');
    expect(axis).toContain('Sun');
    expect(axis.at(-1)).toBe('now');
    expect(tips[0]).toMatch(/Sat/);
    expect(tips[0]).toMatch(/9/);
    expect(tips.at(-1)).toMatch(/Sun/);
    expect(tileFrom(
      { id: 'n', tempC: 8, t: start, wx: 'clear', citation: { attribution: 'NWS' } },
      { hourly: [{ t: start, tempC: 7 }, { t: start + 3600e3, tempC: 6 }] },
    ).times).toEqual([start, start + 3600e3]);
  });

  it('shows twelve city-specific cards on each demo tab', () => {
    for (const id of CITY_IDS as (keyof typeof CITY_TILES)[]) {
      expect(CITY_TILES[id]).toHaveLength(12);
      expect(new Set(CITY_TILES[id]).size).toBe(12);
      for (const tileId of CITY_TILES[id]) {
        expect(TILES.some((spec) => spec.id === tileId)).toBe(true);
      }
    }
    expect(CITY_TILES.chattanooga).not.toEqual(CITY_TILES.boston);
    expect(CITY_TILES.boston).not.toEqual(CITY_TILES.inglewood);
    expect(CITY_TILES.tokyo).not.toEqual(CITY_TILES.dubai);
    expect(CITY_TILES.dubai).not.toEqual(CITY_TILES.montreal);
    expect(CITY_TILES.chattanooga).toContain('earthquakes');
    expect(CITY_TILES.chattanooga).toContain('alerts-flood');
    expect(CITY_TILES.chattanooga).not.toContain('alerts-marine');
    expect(CITY_TILES.boston).toContain('harbor-current');
    expect(CITY_TILES.inglewood).toContain('alerts-fire');
    expect(CITY_TILES.inglewood).not.toContain('harbor-current');
    expect(CITY_TILES.tokyo).toContain('holidays');
    expect(CITY_TILES.dubai).not.toContain('holidays');
    expect(CITY_TILES.dubai).not.toContain('radar');
    expect(CITY_TILES.montreal).toContain('forecast-low');
    expect(CITY_TILES.montreal).not.toContain('alerts-winter');
    expect(alertKind('Flash Flood Warning')).toBe('flood');
    expect(alertKind('Tornado Watch')).toBe('severe');
    expect(alertKind('Winter Storm Warning')).toBe('winter');
    expect(alertKind('High Wind Warning')).toBe('wind');
    expect(alertKind('Red Flag Warning')).toBe('fire');
    expect(alertKind('High Surf Advisory')).toBe('marine');
    expect(alertKind('Heat Advisory')).toBe('other');
    expect(alertKindTile('flood')).toBe('alerts-flood');
    expect(alertKindFromTile('alerts-wind')).toBe('wind');
    expect(alertKindsFor({ marine: false }).map((row) => row.id)).not.toContain('marine');
    expect(alertKindsFor({ marine: true }).map((row) => row.id)).toContain('marine');
    const rows = [
      { event: 'High Wind Warning' },
      { event: 'Wind Advisory' },
      { event: 'High Surf Advisory' },
    ];
    expect(alertsOfKind(rows, 'wind').map((row) => row.event)).toEqual(['High Wind Warning', 'Wind Advisory']);
    expect(alertsOfKind(rows, 'marine').map((row) => row.event)).toEqual(['High Surf Advisory']);
    const tide = TILES.find((spec) => spec.id === 'tide');
    expect(tileVisible(tide, { id: 'chattanooga' })).toBe(false);
    expect(tileVisible(tide, { id: 'boston' })).toBe(true);
    expect(tileVisible(tide, { id: 'tokyo' })).toBe(false);
    const bikes = TILES.find((spec) => spec.id === 'bike-stations');
    expect(tileVisible(bikes, { id: 'montreal' })).toBe(true);
    expect(nextRandomTile(['weather-now', 'radar', 'holidays'], 'radar', () => 0)).toBe('weather-now');
    expect(nextRandomTile(['weather-now', 'radar', 'holidays'], 'radar', () => 0.99)).toBe('holidays');
    expect(nextRandomTile(['weather-now'], 'weather-now', () => 0)).toBe('weather-now');
    expect(cardHasData({ value: 7, series: [7, 6] })).toBe(true);
    expect(cardHasData({ value: 'Christmas Day', series: [5, 12] })).toBe(true);
    expect(cardHasData({ value: 0, image: 'https://example.test/radar.png', series: [] })).toBe(true);
    expect(cardHasData({ value: 0, series: [] })).toBe(false);
    expect(cardHasData({ value: '—', series: [1] })).toBe(false);
    expect(cardHasData({ error: 'reading failed', value: 4, series: [4] })).toBe(false);
  });

  it('maps each live tile onto the H3 region it applies to', () => {
    for (const spec of TILES) expect(TILE_SCOPE[spec.id]).toBeTruthy();
    const weather = tileRegion('weather-now', CITIES.chattanooga);
    const quakes = tileRegion('earthquakes', CITIES.chattanooga);
    const radar = tileRegion('radar', CITIES.chattanooga);
    const holidays = tileRegion('holidays', CITIES.chattanooga);
    expect(weather.cells).toHaveLength(1);
    expect(weather.resolution).toBe(9);
    expect(weather.primary).toMatch(/^[0-9a-f]+$/);
    expect(quakes.resolution).toBe(2);
    expect(quakes.cells.length).toBeGreaterThan(1);
    expect(quakes.primary).not.toBe(weather.primary);
    expect(tileRegion('radiation', CITIES.boston).cells.length).toBeGreaterThan(1);
    expect(radar.cells.length).toBeGreaterThan(1);
    expect(radar.kind).toBe('bounds');
    expect(tileRegion('climate-normals', CITIES.boston).kind).toBe('areas');
    expect(holidays.kind).toBe('country');
    expect(holidays.cells.length).toBeGreaterThan(1);
    expect(holidays.caption).toContain('US');
    const box = regionBbox(radar);
    expect(box[0]).toBeLessThan(box[2]);
    expect(box[1]).toBeLessThan(box[3]);
    const quakeBox = regionBbox(quakes);
    expect(quakeBox[2] - quakeBox[0]).toBeGreaterThan(4);
    expect(tileRegion('weather-now', CITIES.boston).primary).not.toBe(weather.primary);
    expect(tileRegion('weather-now', CITIES.boston).primary).not.toBe(tileRegion('weather-forecast', CITIES.boston).primary);
    expect(tileRegion('harbor-current', CITIES.boston).primary).not.toBe(tileRegion('weather-now', CITIES.boston).primary);
    expect(tileRegion('harbor-wind', CITIES.boston).primary).toBe(tileRegion('harbor-current', CITIES.boston).primary);
    expect(tileRegion('harbor-wind', CITIES.boston).primary).not.toBe(tileRegion('weather-now', CITIES.boston).primary);
    expect(tileRegion('tide', CITIES.boston).primary).not.toBe(tileRegion('weather-forecast', CITIES.boston).primary);
    expect(tileRegion('harbor-wind', CITIES.inglewood).primary).toBe(tileRegion('tide', CITIES.inglewood).primary);
    expect(tileRegion('harbor-wind', CITIES.inglewood).primary).not.toBe(tileRegion('weather-now', CITIES.inglewood).primary);
    expect(tileRegion('river-gauge', CITIES.chattanooga).primary).not.toBe(tileRegion('weather-forecast', CITIES.chattanooga).primary);
    const arrow = flowArrow(CITIES.boston.currentAt, 104, 0.4);
    expect(arrow.features).toHaveLength(3);
    expect(arrow.features[0]?.geometry.coordinates[0]).toEqual([CITIES.boston.currentAt.lon, CITIES.boston.currentAt.lat]);
    const tip = arrow.features[0]?.geometry.coordinates[1];
    expect(tip?.[0]).toBeGreaterThan(CITIES.boston.currentAt.lon);
  });

  it('covers alert tiles with the fetched NWS zone polygons', async () => {
    const fetchImpl = async (url: string) => ({
      ok: true,
      json: async () => ({
        geometry: {
          type: 'Polygon',
          coordinates: [[
            [-71.08, 42.34],
            [-71.04, 42.34],
            [-71.04, 42.37],
            [-71.08, 42.37],
            [-71.08, 42.34],
          ]],
        },
        id: url,
      }),
    });
    const fallback = await resolveTileRegion('alerts-wind', CITIES.chattanooga, (async () => ({ ok: false, status: 500 })) as unknown as typeof fetch);
    expect(fallback.cells.length).toBeGreaterThan(1);
    const marine = await resolveTileRegion('alerts-marine', CITIES.boston, fetchImpl as unknown as typeof fetch);
    const wind = await resolveTileRegion('alerts-wind', CITIES.boston, fetchImpl as unknown as typeof fetch);
    expect(marine.kind).toBe('zones');
    expect(marine.cells.length).toBeGreaterThan(0);
    expect(wind.cells.length).toBeGreaterThan(0);
  });

  it('declares a live tile for every capability on the public page', () => {
    const src = readFileSync(join(here, '../docs/tiles.mjs'), 'utf8');
    const ids = TILES.map((row) => row.id);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(src).toContain(`id: '${id}'`);
    const readme = readFileSync(join(here, '../README.md'), 'utf8');
    for (const id of listCapabilities({ kind: 'capability' }).map((row) => row.id)) {
      if (!ids.includes(id)) continue;
      expect(readme).toContain(`#${id}`);
    }
  });

  it('draws a sparkline path across the series', () => {
    const spark = sparkPath([6, 8, 7, 9], 168, 36, 3);
    expect(spark.d.startsWith('M')).toBe(true);
    expect(spark.d.includes('L')).toBe(true);
    expect(spark.last).toHaveLength(2);
    expect(spark.min).toBe(6);
    expect(spark.max).toBe(9);
    const bars = barRects([6, 8, 7, 9], 220, 56, 2);
    expect(bars).toHaveLength(4);
    expect(bars.at(-1)?.now).toBe(true);
    expect(bars[0]?.h).toBeGreaterThan(0);
    expect(barRects([6, 8, 7, 9], 220, 56, 2, 0)[0]?.now).toBe(true);
    expect(barRects([0, 0.4, 1.2], 220, 56, 2)[0]?.h).toBe(0);
    expect(barRects([634.3, 634.4, 634.5], 220, 56, 2)[0]?.h).toBeGreaterThan(6);
    const frame = radarFrame(CITIES.chattanooga.bounds);
    expect(frame.image.width).toBeGreaterThan(200);
    expect(frame.image.height).toBeGreaterThan(100);
    expect(frame.image.x).toBeGreaterThan(0);
    expect(frame.image.y).toBeGreaterThan(0);
    const nw = frame.projection([CITIES.chattanooga.bounds.west, CITIES.chattanooga.bounds.north]);
    expect(nw?.[0]).toBeCloseTo(frame.image.x, 5);
    expect(nw?.[1]).toBeCloseTo(frame.image.y, 5);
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

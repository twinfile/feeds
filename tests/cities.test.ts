import { describe, expect, it } from 'vitest';
import {
  ckanDatastoreSql,
  eaFloodLatest,
  listedHolidays,
  marineSeaLevel,
  metOfficeWarnings,
  tflBikePoints,
  tflLineStatus,
} from '../src/index.ts';
import { mockIo, NOW } from './mock.ts';

describe('city operator feeds', () => {
  it('reads TfL BikePoint docks and omits out-of-bounds rows', async () => {
    const rows = await tflBikePoints({
      bounds: { south: 51.4, west: -0.3, north: 51.6, east: 0.1 },
      ...mockIo({
        BikePoint: [{
          id: 'BikePoints_1',
          commonName: 'River Street',
          lat: 51.5,
          lon: -0.12,
          additionalProperties: [
            { key: 'NbBikes', value: '4' },
            { key: 'NbEBikes', value: '1' },
            { key: 'NbEmptyDocks', value: '8' },
            { key: 'NbDocks', value: '13' },
            { key: 'Installed', value: 'true' },
            { key: 'Locked', value: 'false' },
          ],
        }, {
          id: 'BikePoints_2',
          commonName: 'Far dock',
          lat: 52.2,
          lon: -0.12,
          additionalProperties: [],
        }],
      }),
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ name: 'River Street', bikes: 4, ebikes: 1, docks: 8, capacity: 13, renting: true });
  });

  it('keeps TfL lines that are not on Good Service', async () => {
    const rows = await tflLineStatus({
      ...mockIo({
        '/Line/Mode/': [{
          id: 'district',
          name: 'District',
          lineStatuses: [{ statusSeverityDescription: 'Good Service' }, {
            statusSeverityDescription: 'Severe Delays',
            reason: 'Signal failure',
            validityPeriods: [{ fromDate: '2026-12-20T17:00:00Z', toDate: '2026-12-20T19:00:00Z', isNow: true }],
          }],
        }],
      }),
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ line: 'district', status: 'Severe Delays', severity: 2 });
  });

  it('parses Met Office warning RSS items', async () => {
    const xml = `<?xml version="1.0"?><rss><channel>
      <item><title>Yellow warning of rain</title><link>https://example.test/warn</link><guid>warn-1</guid><pubDate>Sun, 20 Dec 2026 12:00:00 GMT</pubDate><description>Rain across the region.</description></item>
    </channel></rss>`;
    const rows = await metOfficeWarnings({ region: 'se', ...mockIo({ WarningsRSS: xml }) });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ event: 'Yellow warning of rain', severity: 1, area: 'se' });
  });

  it('reads the latest Environment Agency flood reading', async () => {
    const rec = await eaFloodLatest({
      measure: '0006-level-tidal_level-i-15_min-mAOD',
      station: '0006',
      ...mockIo({
        'flood-monitoring': { items: [{ dateTime: '2026-12-20T17:45:00Z', value: 2.41 }] },
      }),
    });
    expect(rec).toMatchObject({ value: 2.41, station: '0006', unit: 'mAOD' });
    expect(rec.t).toBe(Date.parse('2026-12-20T17:45:00Z'));
  });

  it('reads Open-Meteo marine sea level', async () => {
    const rec = await marineSeaLevel({
      at: { lat: 25.265, lon: 55.31 },
      tz: 'Asia/Dubai',
      ...mockIo({
        'marine-api.open-meteo.com': { current: { time: '2026-12-20T18:00', sea_level_height_msl: 0.32 } },
      }),
    });
    expect(rec.levelMsl).toBe(0.32);
    expect(rec.basis).toBe('estimated');
  });

  it('lists UAE and India holidays that Nager.Date omits', () => {
    expect(listedHolidays({ country: 'AE', year: 2026 }).some((row) => row.name === 'National Day')).toBe(true);
    expect(listedHolidays({ country: 'IN', year: 2026 }).some((row) => row.name === 'Republic Day')).toBe(true);
    expect(listedHolidays({ country: 'AE' })[0]?.t).toBeLessThan(NOW + 400 * 864e5);
  });

  it('reads Analyze Boston CKAN SQL rows', async () => {
    const rows = await ckanDatastoreSql({
      sql: 'SELECT 1',
      ...mockIo({
        datastore_search_sql: { success: true, result: { records: [{ zip: '02108' }] } },
      }),
    });
    expect(rows).toEqual([{ zip: '02108' }]);
  });
});

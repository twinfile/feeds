import { describe, expect, it } from 'vitest';
import {
  airNowAreas,
  airNowMonitors,
  climateHistory,
  climateNormals,
  gbfsStations,
  parseAirNowHourly,
  parseAirNowSites,
  radarComposite,
  harborCurrent,
  riverGauge,
  riverGauges,
  stormReports,
  tideDatums,
  tideFloodLevels,
  tideLevel,
  tidePredictions,
  waterGauges,
  waterTemperature,
} from '../src/index.ts';
import { mockIo, NOW } from './mock.ts';

const bounds = { south: 34.96, west: -85.5, north: 35.18, east: -85.12 };

describe('local city feeds', () => {
  it('converts ACIS daily history and normals', async () => {
    const days = await climateHistory({
      station: 'KCHA',
      startDate: '2026-12-18',
      endDate: '2026-12-19',
      ...mockIo({
        'data.rcc-acis.org': { data: [['2026-12-18', '50', '32', '0', 'T', 'M'], ['2026-12-19', 'M', '30', '0.10', '0', '0']] },
      }),
    });
    expect(days).toEqual([{ date: '2026-12-18', minC: 0, maxC: 10, precipMm: 0, snowMm: 0, trace: true }]);
    const normals = await climateNormals({
      station: 'CHAthr 9',
      date: '2026-12-20',
      recordsFromYear: 1890,
      ...mockIo({
        'data.rcc-acis.org': (url: string) => url.includes('smry')
          ? { smry: [[72, '1990-12-20'], [8, '1963-12-20'], [2.1, '2009-12-20']] }
          : { data: [['2026-12-20', 52, 34, 0.12, 'M']] },
      }),
    });
    expect(normals).toMatchObject({ highC: 11.1, lowC: 1.1, precipMm: 3, recordHighYear: 1990, recordSnowMm: 53.3 });
  });

  it('builds radar frames from the IEM composite time', async () => {
    const rec = await radarComposite({
      bounds,
      ...mockIo({ 'n0q_0.json': { meta: { valid: '2026-12-20T17:55:00Z' } } }),
    });
    expect(rec.frames).toHaveLength(13);
    expect(rec.tiles).toContain('USCOMP-N0Q-202612201755/{z}/{x}/{y}.png');
    expect(rec.t).toBe(Date.parse('2026-12-20T17:55:00Z'));
  });

  it('parses AirNow areas and in-bounds monitors', async () => {
    const areas = await airNowAreas({
      state: 'TN',
      areas: ['Chattanooga'],
      tz: 'America/New_York',
      ...mockIo({
        'reportingarea.dat': 'x|12/20/26|15:00|EST|...|O|...|Chattanooga|TN|...|...|PM2.5|53|Moderate\nx|12/20/26|15:00|EST|...|O|...|Nashville|TN|...|...|PM2.5|40|Good',
      }),
    });
    expect(areas).toEqual([{ name: 'Chattanooga', state: 'TN', pollutant: 'PM2.5', aqi: 53, category: 'Moderate', t: Date.parse('2026-12-20T20:00:00Z') }]);
    const sites = parseAirNowSites([
      '470654002|PM2.5|4002|Siskin Dr|Active|TN5|Agency|R4|35.051006|-85.292867',
      '470651011|O3|1011|Soddy Daisy|Active|TN5|Agency|R4|35.233655|-85.181864',
    ].join('\n'), bounds);
    expect(sites.map((site) => site.id)).toEqual(['470654002']);
    expect(parseAirNowHourly('12/20/26|17:00|470654002|Siskin Dr|-5|PM2.5|UG/M3|7.5|Agency')[0]?.value).toBe(7.5);
    const monitors = await airNowMonitors({
      bounds,
      ...mockIo({
        'monitoring_site_locations.dat': '840470654002|PM2.5|4002|Siskin Dr|Active|TN5|Agency|R4|35.051006|-85.292867',
        'HourlyData_': '12/20/26|17:00|470654002|Siskin Dr|-5|PM2.5|UG/M3|7.5|Agency',
      }),
    });
    expect(monitors[0]).toMatchObject({ name: 'Siskin Dr', readings: [{ param: 'PM2.5', value: 7.5, unit: 'µg/m³' }] });
  });

  it('skips a short AirNow hourly file for the previous complete hour', async () => {
    const monitors = await airNowMonitors({
      bounds,
      now: () => Date.parse('2026-12-20T22:10:00Z'),
      fetch: async (input) => {
        const url = String(input);
        if (url.includes('monitoring_site_locations.dat')) {
          return new Response('840470654002|PM2.5|4002|Siskin Dr|Active|TN5|Agency|R4|35.051006|-85.292867', { status: 200 });
        }
        if (url.includes('HourlyData_2026122022')) {
          return new Response('12/20/26|22:00|000050113|Laval|-5|PM2.5|UG/M3|1.0|Canada\n', { status: 200 });
        }
        if (url.includes('HourlyData_2026122021')) {
          const rows = Array.from({ length: 4000 }, (_, i) => `12/20/26|21:00|00005${String(i).padStart(4, '0')}|X|-5|PM2.5|UG/M3|1.0|Agency`);
          rows[0] = '12/20/26|21:00|470654002|Siskin Dr|-5|PM2.5|UG/M3|6.9|Agency';
          return new Response(rows.join('\n'), { status: 200 });
        }
        return new Response('missing', { status: 404 });
      },
    });
    expect(monitors[0]).toMatchObject({ name: 'Siskin Dr', readings: [{ param: 'PM2.5', value: 6.9 }] });
  });

  it('filters storm reports, river gauges, water sites, and GBFS docks', async () => {
    const reports = await stormReports({
      offices: ['MRX'],
      bounds,
      padDeg: 0.05,
      ...mockIo({
        'lsr.geojson': { features: [{ properties: { wfo: 'MRX', type: 'TSTM', typetext: 'TSTM WND DMG', city: '1 N Chattanooga', valid: '2026-12-20T16:00:00Z', magf: 50, unit: 'MPH', remark: 'tree', source: 'Public' }, geometry: { coordinates: [-85.3, 35.05] } }] },
      }),
    });
    expect(reports[0]).toMatchObject({ office: 'MRX', code: 'TSTM', kind: 'TSTM WND DMG', magnitude: 50 });
    const river = await riverGauge({
      station: 'CHAT1',
      ...mockIo({
        'gauges/CHAT1': { name: 'Tennessee River at Chattanooga', latitude: 35.05, longitude: -85.3, status: { observed: { validTime: '2026-12-20T17:00:00Z', primary: 635.2, secondary: 12.4, floodCategory: 'no_flooding' } }, flood: { categories: { action: { stage: 649 }, minor: { stage: 651.1 } } } },
      }),
    });
    expect(river).toMatchObject({ stageFt: 635.2, flowCfs: 12400, actionStageFt: 649 });
    const withHistory = await riverGauge({
      station: 'CHAT1',
      ...mockIo({
        'stageflow/observed': { primaryUnits: 'ft', data: [{ validTime: '2026-12-20T16:00:00Z', primary: 635.1 }, { validTime: '2026-12-20T17:00:00Z', primary: 635.2 }, { validTime: '2026-12-20T18:00:00Z', primary: -9999 }] },
        'gauges/CHAT1': { name: 'Tennessee River at Chattanooga', latitude: 35.05, longitude: -85.3, status: { observed: { validTime: '2026-12-20T17:00:00Z', primary: 635.2, secondary: 12.4, floodCategory: 'no_flooding' } }, flood: { categories: { action: { stage: 649 }, minor: { stage: 651.1 } } } },
      }),
    });
    expect(withHistory.samples?.map((row) => row.stageFt)).toEqual([635.1, 635.2]);
    const gauges = await waterGauges({
      bounds,
      skipIds: ['USGS-03568000'],
      ...mockIo({
        'latest-continuous': { features: [{ properties: { monitoring_location_id: 'USGS-03568500', parameter_code: '00060', time: '2026-12-20T17:00:00Z', value: '100' }, geometry: { coordinates: [-85.3, 35.05] } }] },
        'monitoring-locations': { features: [{ id: 'USGS-03568500', properties: { monitoring_location_name: 'South Chickamauga Creek', site_type: 'Stream' } }] },
      }),
    });
    expect(gauges[0]?.readings[0]).toMatchObject({ param: 'Flow', unit: 'm³/s' });
    const bikes = await gbfsStations({
      infoUrl: 'https://example.test/station_information',
      statusUrl: 'https://example.test/station_status',
      bounds,
      ebikeTypeIds: ['EFIT'],
      ...mockIo({
        station_information: { data: { stations: [{ station_id: '1', name: [{ language: 'en', text: 'Market St' }], lat: 35.05, lon: -85.3, capacity: 12 }] } },
        station_status: { last_updated: NOW / 1000, data: { stations: [{ station_id: '1', is_installed: 1, is_renting: 1, is_returning: 1, num_vehicles_available: 5, num_docks_available: 7, vehicle_types_available: [{ vehicle_type_id: 'EFIT', count: 2 }], last_reported: NOW / 1000 }] } },
      }),
    });
    expect(bikes[0]).toMatchObject({ name: 'Market St', bikes: 5, ebikes: 2, docks: 7 });
  });

  it('reads CO-OPS harbor tide products and NWPS gauges in bounds', async () => {
    const io = mockIo({
      'datums.json': { datums: [{ name: 'MLLW', value: 0 }, { name: 'MSL', value: 1.5 }, { name: 'MHHW', value: 2.9 }] },
      'floodlevels.json': { nws_minor: 12.2, nws_moderate: 13, nws_major: 14 },
      'interval=hilo': { predictions: [{ t: '2026-12-21 04:00', v: '3.1', type: 'H' }, { t: '2026-12-21 10:00', v: '0.2', type: 'L' }] },
      'product=predictions': { predictions: [{ t: '2026-12-20 17:00', v: '1.8' }, { t: '2026-12-20 18:00', v: '2.0' }] },
      'product=water_level': { data: [{ t: '2026-12-20 18:00', v: '2.05' }] },
      'product=water_temperature': { data: [{ t: '2026-12-20 18:00', v: '6.4' }] },
      'product=currents': { data: [{ t: '2026-12-20 18:00', s: '40', d: '180' }] },
      'nwps/v1/gauges?': { gauges: [{ lid: 'CHAD', name: 'Charles River (IN MLLW)', latitude: 42.37, longitude: -71.06, status: { observed: { validTime: '2026-12-20T17:00:00Z', primary: 3.2, primaryUnit: 'ft', floodCategory: 'no_flooding' }, forecast: { validTime: '2026-12-21T00:00:00Z', primary: 8.1, floodCategory: 'action' } } }] },
    });
    expect(await tideDatums({ station: 8443970, ...io })).toMatchObject({ mslM: 1.5, mhhwM: 2.9 });
    expect((await tideFloodLevels({ station: 8443970, ...io })).minorM).toBeCloseTo(3.719, 3);
    const pred = await tidePredictions({ station: 8443970, ...io });
    expect(pred.highLow[0]).toMatchObject({ type: 'H', levelM: 3.1 });
    expect((await tideLevel({ station: 8443970, datum: 'MLLW', ...io })).samples.at(-1)?.levelM).toBe(2.05);
    expect((await waterTemperature({ station: 8443970, ...io })).valueC).toBe(6.4);
    expect(await harborCurrent({ station: 'bh0101', ...io })).toMatchObject({ speedMps: 0.4, towardDeg: 180 });
    const rivers = await riverGauges({ bounds: { south: 42.15, west: -71.34, north: 42.58, east: -70.74 }, ...io });
    expect(rivers[0]).toMatchObject({ station: 'CHAD', name: 'Charles River', forecastCategory: 'action' });
  });
});

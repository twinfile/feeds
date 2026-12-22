import { describe, expect, it } from 'vitest';
import {
  airQuality,
  fetchNagerCountries,
  fetchOpenMeteoDailyArchive,
  fetchSwpcScaleAlerts,
  fetchUsgsFdsn,
  holidays,
  parseFirmsDetections,
  radiation,
  safecastAir,
  tide,
} from '../src/index.ts';
import { mockIo, NOW } from './mock.ts';

const at = { lat: 35.0456, lon: -85.3097 };

describe('shared providers', () => {
  it('filters Nager holidays to the requested counties', async () => {
    const rows = await holidays({
      country: 'US',
      year: 2026,
      counties: ['US-TN'],
      ...mockIo({
        'PublicHolidays/2026/US': [
          { date: '2026-12-25', name: 'Christmas Day', localName: 'Christmas Day', countryCode: 'US', global: true, counties: null, types: ['Public'] },
          { date: '2026-03-31', name: 'Cesar Chavez Day', countryCode: 'US', global: false, counties: ['US-CA'], types: ['Public'] },
        ],
      }),
    });
    expect(rows.map((row) => row.name)).toEqual(['Christmas Day']);
  });

  it('lists Nager countries', async () => {
    const codes = await fetchNagerCountries(mockIo({
      AvailableCountries: [{ countryCode: 'us', name: 'United States' }, { countryCode: 'ca', name: 'Canada' }],
    }));
    expect(codes).toEqual(['CA', 'US']);
  });

  it('reads Open-Meteo air quality and archive daily series', async () => {
    const air = await airQuality({
      at,
      ...mockIo({
        'air-quality-api.open-meteo.com': { current: { time: 1797789600, us_aqi: 42, pm2_5: 8.1, pm10: 12, ozone: 30, nitrogen_dioxide: 11, dust: 1, aerosol_optical_depth: 0.1, uv_index: 2, uv_index_clear_sky: 3 }, hourly: { time: [1797786000, 1797789600, 1797793200], us_aqi: [40, 42, 44], pm2_5: [7.4, 8.1, 8.6], uv_index: [1, 4, 2] } },
      }),
    });
    expect(air.aqi).toBe(42);
    expect(air.uvMaxToday).toBe(4);
    expect(air.hourly?.map((row) => row.aqi)).toEqual([40, 42, 44]);
    const daily = await fetchOpenMeteoDailyArchive({
      at,
      startDate: '2026-01-01',
      endDate: '2026-01-02',
      ...mockIo({
        'archive-api.open-meteo.com': { daily: { time: ['2026-01-01'], temperature_2m_max: [4], temperature_2m_min: [-1], temperature_2m_mean: [1.5], precipitation_sum: [0] } },
      }),
    });
    expect(daily.time).toEqual(['2026-01-01']);
  });

  it('parses FIRMS detections and USGS FDSN pages', async () => {
    const rows = parseFirmsDetections('latitude,longitude,acq_date,acq_time,satellite,instrument,confidence,frp,daynight\n35.05,-85.30,2026-12-20,1740,N20,VIIRS,n,62.4,D\n');
    expect(rows[0]).toMatchObject({ latitude: 35.05, satellite: 'N20', frp: 62.4 });
    const page = await fetchUsgsFdsn({
      start: '2026-12-01',
      ...mockIo({ 'fdsnws/event/1/query': { features: [{ id: 'x' }] } }),
    });
    expect(page).toMatchObject({ features: [{ id: 'x' }] });
  });

  it('reads SWPC scales, Safecast, and a NOAA tide', async () => {
    const scales = await fetchSwpcScaleAlerts(mockIo({
      'noaa-scales.json': [['Date', 'R', 'S', 'G'], ['2026-12-20', '0', '0', '2']],
    }));
    expect(scales[0]).toMatchObject({ scale: 'G', level: 2 });
    const rad = await radiation({
      at,
      bounds: { south: 34.96, west: -85.5, north: 35.18, east: -85.12 },
      ...mockIo({
        'api.safecast.org': [{ id: 1, device_id: 9, latitude: 35.05, longitude: -85.3, value: 22, unit: 'cpm', captured_at: '2026-12-19T12:00:00Z' }],
      }),
    });
    expect(rad[0]?.value).toBe(22);
    const air = await safecastAir({
      at,
      bounds: { south: 34.96, west: -85.5, north: 35.18, east: -85.12 },
      ...mockIo({
        's3.us-west-2.amazonaws.com/?': '<ListBucketResult><Key>ingest/prd/s3raw/2026-12-20/a.json</Key></ListBucketResult>',
        'ingest/prd/s3raw/2026-12-20/a.json': `${JSON.stringify({
          payload: {
            pms_pm02_5: 9.4,
            loc_lat: 35.05,
            loc_lon: -85.3,
            when_captured: '2026-12-19T12:00:00Z',
            service_md5: 'air-1',
          },
        })}\n\n`,
        'blues-event-archive.s3.us-east-1.amazonaws.com/?': '<ListBucketResult></ListBucketResult>',
      }),
    });
    expect(air[0]?.value).toBe(9.4);
    const level = await tide({
      station: 9447130,
      ...mockIo({
        'tidesandcurrents.noaa.gov': { data: [{ t: '2026-12-20 17:00', v: '1.10' }, { t: '2026-12-20 17:30', v: '1.20' }, { t: '2026-12-20 18:00', v: '1.30' }] },
      }),
    });
    expect(level.levelMsl).toBe(1.3);
    expect(level.trend).toBe('rising');
    expect(NOW).toBeGreaterThan(0);
  });

  it('rejects a FIRMS CSV that is missing required columns', () => {
    expect(parseFirmsDetections('')).toEqual([]);
    expect(() => parseFirmsDetections('lat,lon\n1,2\n')).toThrow(/required columns/);
    expect(parseFirmsDetections('latitude,longitude,acq_date,acq_time,satellite,instrument,confidence\n35.1,-85.3,2026-12-20,1545,N,VIIRS,h\n')[0]).toMatchObject({
      latitude: 35.1,
      longitude: -85.3,
      satellite: 'N',
    });
  });
});

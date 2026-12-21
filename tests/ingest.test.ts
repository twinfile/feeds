import { describe, expect, it } from 'vitest';
import {
  fetchArcgisGeoJson,
  fetchEmscFdsn,
  fetchFirmsAreaCsv,
  fetchGdacsEvents,
  fetchIpawsArchive,
  fetchMeteoAlarmWarnings,
  fetchNwsActiveAlerts,
  fetchOpenAqLatest,
  fetchSafecastMeasurements,
  fetchUsgsVolcanoNotifications,
  firmsAreaCsvUrl,
  ipawsArchiveRows,
  nwsActiveAlertsUrl,
} from '../src/index.ts';
import { mockIo } from './mock.ts';

describe('ingest primitives', () => {
  it('adds NWS event filters to the active alerts URL', () => {
    const url = nwsActiveAlertsUrl({ events: ['Tsunami Warning', 'Tsunami Watch'] });
    expect(url).toContain('event=Tsunami+Warning');
    expect(url).toContain('event=Tsunami+Watch');
  });

  it('fetches raw NWS alerts for ingest', async () => {
    const payload = { type: 'FeatureCollection', features: [{ id: 'a' }] };
    const raw = await fetchNwsActiveAlerts({
      events: ['Tsunami Warning'],
      ...mockIo({ 'alerts/active': payload }),
    });
    expect(raw).toEqual(payload);
  });

  it('reads IPAWS archive rows from either OpenFEMA key', async () => {
    expect(ipawsArchiveRows({ IpawsArchivedAlerts: [{ identifier: 'a' }] })).toHaveLength(1);
    expect(ipawsArchiveRows({ value: [{ identifier: 'b' }] })).toHaveLength(1);
    const raw = await fetchIpawsArchive({
      filter: "sent ge '2026-01-01'",
      skip: 0,
      top: 10,
      ...mockIo({ IpawsArchivedAlerts: { IpawsArchivedAlerts: [{ identifier: 'wx1' }] } }),
    });
    expect(ipawsArchiveRows(raw)[0]?.identifier).toBe('wx1');
  });

  it('builds FIRMS area CSV URLs from the catalog', async () => {
    const url = firmsAreaCsvUrl({
      mapKey: 'demo',
      dataset: 'VIIRS_NOAA20_NRT',
      area: '-85,34,-84,36',
      dayRange: 1,
    });
    expect(url).toContain('/area/csv/demo/VIIRS_NOAA20_NRT/-85,34,-84,36/1');
    const csv = await fetchFirmsAreaCsv({
      mapKey: 'demo',
      dataset: 'VIIRS_NOAA20_NRT',
      area: 'world',
      dayRange: 1,
    }, mockIo({ '/area/csv/': 'latitude,longitude\n1,2\n' }));
    expect(csv).toContain('latitude');
  });

  it('fetches Safecast, OpenAQ, volcano, EMSC, GDACS, MeteoAlarm, and ArcGIS pages', async () => {
    const io = mockIo({
      'measurements.json': [{ id: 1 }],
      'api.openaq.org/v2/latest': { results: [{ locationId: 9 }] },
      'notifications/recent': [{ notificationId: 'v1' }],
      'seismicportal.eu': { features: [{ id: 'emsc1' }] },
      'geteventlist/SEARCH': { features: [{ id: 'gdacs1' }] },
      'feeds-austria': { warnings: [{ id: 'm1' }] },
      FeatureServer: { type: 'FeatureCollection', features: [] },
    });
    await expect(fetchSafecastMeasurements({ capturedAfter: '2026-12-01', page: 1, limit: 25, ...io })).resolves.toEqual([{ id: 1 }]);
    await expect(fetchOpenAqLatest({ parameter: 'pm25', ...io })).resolves.toMatchObject({ results: [{ locationId: 9 }] });
    await expect(fetchUsgsVolcanoNotifications(io)).resolves.toEqual([{ notificationId: 'v1' }]);
    await expect(fetchEmscFdsn({ start: '2026-12-01', end: '2026-12-02', ...io })).resolves.toMatchObject({ features: [{ id: 'emsc1' }] });
    await expect(fetchGdacsEvents({ fromDate: '2026-12-01', toDate: '2026-12-02', ...io })).resolves.toMatchObject({ features: [{ id: 'gdacs1' }] });
    await expect(fetchMeteoAlarmWarnings('austria', io)).resolves.toMatchObject({ warnings: [{ id: 'm1' }] });
    await expect(fetchArcgisGeoJson({
      url: 'https://example.test/FeatureServer/0/query',
      where: '1=1',
      ...io,
    })).resolves.toMatchObject({ type: 'FeatureCollection' });
  });
});

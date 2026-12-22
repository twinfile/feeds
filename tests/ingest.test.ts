import { crc32 } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
  buildCensusAcsUrl,
  cdcSviCsvUrls,
  fetchArcgisGeoJson,
  fetchCensusAcs,
  fetchCdcSviCsv,
  fetchCensusGeocode,
  fetchEmscFdsn,
  fetchFccFmQuery,
  fetchFccTvQuery,
  fetchIrsCsv,
  fetchLodesWac,
  fetchZipCentroidsCsv,
  fetchFirmsAreaCsv,
  fetchGdacsEvents,
  fetchGlofasAlerts,
  fetchGtfsZip,
  fetchHurrevacStormAdvisories,
  fetchIpawsArchive,
  fetchMeteoAlarmAreaGeometry,
  fetchMeteoAlarmWarnings,
  fetchMobilityDatabaseCsv,
  fetchMusicBrainzEvents,
  fetchNwsActiveAlerts,
  fetchOpenAqLatest,
  fetchSafecastAirObject,
  fetchSafecastMeasurements,
  fetchStormEventsCsv,
  fetchWorldPopRaster,
  fccFmQueryUrl,
  fccTvQueryUrl,
  fetchTheSportsDbJson,
  fetchUsgsVolcanoNotifications,
  firmsAreaCsvUrl,
  glofasAlertsUrl,
  hurrevacStormJsonUrl,
  ipawsArchiveRows,
  irsCountyMigrationUrls,
  listSafecastAirDayKeys,
  listS3ObjectKeys,
  listSourceCoopKeys,
  lodesWacUrl,
  normalizeSafecastAirPayload,
  nwsActiveAlertsUrl,
  parseSafecastAirObject,
  s3ListUrl,
  airnote,
  airnoteKeyRange,
  normalizeAirnoteEvent,
  parseAirnoteObject,
  safecastAir,
  safecastAirReadings,
  safecastAirScanStartDay,
  stormEventsCsvZipUrl,
  tigerZipUrl,
  unzipCsvText,
  worldPopRasterUrl,
} from '../src/index.ts';

function storedZip(name: string, text: string): Buffer {
  const data = Buffer.from(text, 'utf8');
  const nameBuf = Buffer.from(name, 'utf8');
  const crc = crc32(data);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(data.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(nameBuf.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(data.length, 20);
  central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(nameBuf.length, 28);
  const localPart = Buffer.concat([local, nameBuf, data]);
  const centralPart = Buffer.concat([central, nameBuf]);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(1, 8);
  eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(centralPart.length, 12);
  eocd.writeUInt32LE(localPart.length, 16);
  return Buffer.concat([localPart, centralPart, eocd]);
}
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
    const safecastUrls: string[] = [];
    await expect(fetchSafecastMeasurements({
      capturedAfter: '2026-12-01',
      page: 1,
      limit: 25,
      ...io,
      fetch: async (input) => {
        safecastUrls.push(String(input));
        return io.fetch!(input);
      },
    })).resolves.toEqual([{ id: 1 }]);
    expect(safecastUrls[0]).toContain('per_page=25');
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

  it('fetches GloFAS, HURREVAC, storm events, sports, music, GTFS, Mobility Database, Safecast Air, and MeteoAlarm geometry', async () => {
    const zip = storedZip('storms.csv', 'event_id\n1\n');
    const io = mockIo({
      'ows.globalfloods.eu': { features: [{ id: 'flood1' }] },
      'hurrevac-storm-advisories/storm/al012026.json': [{ stormId: 'al012026' }],
      'data.source.coop/troyschmidt/?': '<ListBucketResult><Key>hurrevac-storm-advisories/storm/al012026.json</Key></ListBucketResult>',
      'storm_events_all_2024.csv.zip': zip,
      'thesportsdb.com/api/v1/json/123/': { events: [{ idEvent: '9' }] },
      'musicbrainz.org/ws/2/event': { count: 1, events: [{ id: 'mb1' }] },
      'gtfs.zip': Buffer.from([0x50, 0x4b, 0x03, 0x04]),
      'feeds_v2.csv': 'id,name\nmdb-1,Demo\n',
      'safecastdata-us-west-2': '<ListBucketResult><Key>ingest/prd/s3raw/2026-12-20/a.json</Key></ListBucketResult>',
      'EMMA_ID/IT003.geojson': '{"type":"Polygon"}',
    });
    expect(glofasAlertsUrl()).toContain('typeName=sum_alerts');
    expect(hurrevacStormJsonUrl('al012026')).toContain('troyschmidt/hurrevac-storm-advisories/storm/al012026.json');
    expect(stormEventsCsvZipUrl(2024)).toContain('earthgenome/storm-events-db/csv/storm_events_all_2024.csv.zip');
    expect(unzipCsvText(zip)).toContain('event_id');
    await expect(fetchGlofasAlerts(io)).resolves.toMatchObject({ features: [{ id: 'flood1' }] });
    await expect(listSourceCoopKeys({ account: 'troyschmidt', prefix: 'hurrevac-storm-advisories/storm/', ...io })).resolves.toEqual([
      'hurrevac-storm-advisories/storm/al012026.json',
    ]);
    await expect(fetchHurrevacStormAdvisories('al012026', io)).resolves.toEqual([{ stormId: 'al012026' }]);
    await expect(fetchStormEventsCsv(2024, io)).resolves.toContain('event_id');
    await expect(fetchTheSportsDbJson('eventsnextleague.php?id=4391', io)).resolves.toMatchObject({ events: [{ idEvent: '9' }] });
    await expect(fetchMusicBrainzEvents({ year: 2026, country: 'US', ...io })).resolves.toMatchObject({ events: [{ id: 'mb1' }] });
    await expect(fetchGtfsZip({ url: 'https://example.test/gtfs.zip', ...io })).resolves.toEqual(Uint8Array.from([0x50, 0x4b, 0x03, 0x04]));
    await expect(fetchMobilityDatabaseCsv(io)).resolves.toContain('mdb-1');
    await expect(listSafecastAirDayKeys('2026-12-20', io)).resolves.toEqual(['ingest/prd/s3raw/2026-12-20/a.json']);
    await expect(fetchMeteoAlarmAreaGeometry('EMMA_ID', 'IT003', io)).resolves.toContain('Polygon');
  });

  it('builds Census, LODES, IRS, and CDC URLs and fetches those public tables', async () => {
    expect(buildCensusAcsUrl({ get: 'B01001_001E', for: 'zip code tabulation area:40202' })).toContain('api.census.gov/data/2023/acs/acs5');
    expect(tigerZipUrl('zcta', '2024')).toBe('https://www2.census.gov/geo/tiger/TIGER2024/ZCTA520/tl_2024_us_zcta520.zip');
    expect(lodesWacUrl('tn', 2022)).toContain('/tn/wac/tn_wac_S000_JT00_2022.csv.gz');
    expect(irsCountyMigrationUrls('2223').inflowUrl).toContain('countyinflow2223.csv');
    expect(cdcSviCsvUrls()[0]).toContain('SVI_2022_US.csv');
    const io = mockIo({
      'acs/acs5': [['NAME'], ['Jefferson']],
      'geocoder/geographies/coordinates': { result: { geographies: { 'Census Tracts': [{ GEOID: '47037' }] } } },
      'tn_wac_S000_JT00_2022.csv.gz': Buffer.from('gz'),
      'countyinflow2223.csv': 'y1_statefips_origin\n01\n',
      'US%2520Zip%2520Codes': 'zipcode,lat,lng\n37203,36.1,-86.8\n',
    });
    await expect(fetchCensusAcs({ get: 'NAME', for: 'county:*', in: 'state:*', ...io })).resolves.toEqual([['NAME'], ['Jefferson']]);
    await expect(fetchCensusGeocode(-86.78, 36.16, io)).resolves.toMatchObject({
      result: { geographies: { 'Census Tracts': [{ GEOID: '47037' }] } },
    });
    await expect(fetchLodesWac('tn', 2022, io)).resolves.toEqual(Uint8Array.from(Buffer.from('gz')));
    await expect(fetchIrsCsv(irsCountyMigrationUrls('2223').inflowUrl, io)).resolves.toContain('y1_statefips_origin');
    await expect(fetchZipCentroidsCsv(io)).resolves.toContain('37203');
  });

  it('lists public S3 keys and parses Safecast Air ingest objects', async () => {
    expect(s3ListUrl('safecastdata-us-west-2', 'us-west-2')).toContain('s3.us-west-2.amazonaws.com');
    expect(worldPopRasterUrl('gbr')).toContain('/GBR/gbr_ppp_2020_constrained.tif');
    expect(fccTvQueryUrl()).toContain('tvq?');
    expect(fccFmQueryUrl()).toContain('fmq?');
    const envelope = `${JSON.stringify({
      payload: {
        pms_pm02_5: 12.5,
        loc_lat: 36.1,
        loc_lon: -86.8,
        when_captured: '2026-12-20T12:00:00.000Z',
        service_md5: 'abc',
      },
    })}\n\n`;
    expect(parseSafecastAirObject(envelope)).toHaveLength(1);
    expect(normalizeSafecastAirPayload(parseSafecastAirObject(envelope)[0]!)).toMatchObject({
      id: 'abc',
      lat: 36.1,
      lon: -86.8,
      value: 12.5,
    });
    const io = mockIo({
      's3.us-west-2.amazonaws.com/?': (url) => {
        if (url.includes('prefix=ingest%2Fprd%2Fs3raw%2F2026-12-20')) {
          return '<ListBucketResult><Key>ingest/prd/s3raw/2026-12-20/a.json</Key></ListBucketResult>';
        }
        if (url.includes('prefix=ingest%2Fprd%2Fs3raw%2F2026-12-')) {
          return '<ListBucketResult><Key>ingest/prd/s3raw/2026-12-20/a.json</Key></ListBucketResult>';
        }
        return '<ListBucketResult></ListBucketResult>';
      },
      'ingest/prd/s3raw/2026-12-20/a.json': envelope,
      'SVI_2022_US.csv': 'FIPS,RPL_THEMES\n47037,0.4\n',
      'gbr_ppp_2020_constrained.tif': Buffer.from('tif'),
      'tvq?': 'tv-row',
      'fmq?': 'fm-row',
    });
    await expect(listS3ObjectKeys({
      bucket: 'safecastdata-us-west-2',
      region: 'us-west-2',
      prefix: 'ingest/prd/s3raw/2026-12-20/',
      ...io,
    })).resolves.toEqual(['ingest/prd/s3raw/2026-12-20/a.json']);
    await expect(listSafecastAirDayKeys('2026-12-20', io)).resolves.toEqual(['ingest/prd/s3raw/2026-12-20/a.json']);
    await expect(fetchSafecastAirObject('ingest/prd/s3raw/2026-12-20/a.json', io)).resolves.toContain('pms_pm02_5');
    await expect(safecastAirScanStartDay(io)).resolves.toBe('2026-12-20');
    await expect(fetchCdcSviCsv(io)).resolves.toContain('47037');
    await expect(fetchWorldPopRaster({ iso3: 'gbr', ...io })).resolves.toEqual(Uint8Array.from(Buffer.from('tif')));
    await expect(fetchFccTvQuery(io)).resolves.toBe('tv-row');
    await expect(fetchFccFmQuery(io)).resolves.toBe('fm-row');
  });

  it('reads nearby Safecast Air PM readings from the ingest archive', async () => {
    const envelope = `${JSON.stringify({
      payload: {
        pms_pm02_5: 18.2,
        loc_lat: 35.05,
        loc_lon: -85.3,
        when_captured: '2026-12-20T12:00:00.000Z',
        device_urn: 'solarcast:9',
        service_md5: 'pm-1',
      },
    })}\n\n${JSON.stringify({
      payload: {
        pms_pm02_5: 41,
        loc_lat: 51.5,
        loc_lon: -0.12,
        when_captured: '2026-12-20T12:05:00.000Z',
        device_urn: 'solarcast:london',
        service_md5: 'pm-2',
      },
    })}\n\n`;
    const io = mockIo({
      's3.us-west-2.amazonaws.com/?': (url) => {
        if (url.includes('2026-12-20') || url.includes('prefix=ingest%2Fprd%2Fs3raw%2F2026-12-')) {
          return '<ListBucketResult><Key>ingest/prd/s3raw/2026-12-20/a.json</Key></ListBucketResult>';
        }
        return '<ListBucketResult></ListBucketResult>';
      },
      'ingest/prd/s3raw/2026-12-20/a.json': envelope,
      'blues-event-archive.s3.us-east-1.amazonaws.com/?': '<ListBucketResult></ListBucketResult>',
    });
    const nearby = await safecastAir({
      at: { lat: 35.0456, lon: -85.3097 },
      bounds: { south: 34.96, west: -85.5, north: 35.18, east: -85.12 },
      ...io,
    });
    expect(nearby).toHaveLength(1);
    expect(nearby[0]).toMatchObject({
      id: 'pm-1',
      value: 18.2,
      unit: 'µg/m³',
      parameter: 'pms_pm02_5',
      deviceId: 'solarcast:9',
    });
    const archive = await safecastAirReadings({ lookbackDays: 1, maxObjects: 1, ...io });
    expect(archive.map((row) => row.id)).toEqual(['pm-1', 'pm-2']);
  });

  it('reads nearby Airnote PM readings and merges them into Safecast Air', async () => {
    expect(airnoteKeyRange('airnote/2026-12/2026-12-20-12:00:00-2026-12-20-18:00:00-2.json')).toEqual({
      startMs: Date.parse('2026-12-20T12:00:00Z'),
      endMs: Date.parse('2026-12-20T18:00:00Z'),
    });
    const events = [
      {
        event: 'note-1',
        device: 'dev:9',
        when: Date.parse('2026-12-20T12:00:00Z') / 1000,
        best_lat: 35.05,
        best_lon: -85.3,
        body: { pm02_5: 11.6 },
      },
      {
        event: 'note-2',
        device: 'dev:london',
        when: Date.parse('2026-12-20T12:05:00Z') / 1000,
        best_lat: 51.5,
        best_lon: -0.12,
        body: { pm02_5: 22 },
      },
    ];
    expect(parseAirnoteObject(events)).toHaveLength(2);
    expect(normalizeAirnoteEvent(events[0]!)).toMatchObject({
      id: 'note-1',
      value: 11.6,
      deviceId: 'dev:9',
      parameter: 'pm02_5',
    });
    const io = mockIo({
      's3.us-west-2.amazonaws.com/?': '<ListBucketResult></ListBucketResult>',
      'blues-event-archive.s3.us-east-1.amazonaws.com/?': '<ListBucketResult><Key>airnote/2026-12/2026-12-20-12:00:00-2026-12-20-18:00:00-2.json</Key></ListBucketResult>',
      'airnote/2026-12/2026-12-20-12:00:00-2026-12-20-18:00:00-2.json': events,
    });
    const nearby = await airnote({
      at: { lat: 35.0456, lon: -85.3097 },
      bounds: { south: 34.96, west: -85.5, north: 35.18, east: -85.12 },
      ...io,
    });
    expect(nearby).toHaveLength(1);
    expect(nearby[0]?.value).toBe(11.6);
    const merged = await safecastAir({
      at: { lat: 35.0456, lon: -85.3097 },
      bounds: { south: 34.96, west: -85.5, north: 35.18, east: -85.12 },
      ...io,
    });
    expect(merged.map((row) => row.id)).toEqual(['note-1']);
  });
});

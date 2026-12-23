import { deflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
  adsbFiAircraft,
  arcgisFeatures,
  caltransClosures,
  ckanDatastoreSearch,
  erddapTable,
  lastFinite,
  parseDmsPair,
  parseSmartHubsCsv,
  smartHubs,
  celestrakElements,
  ebirdObservations,
  gtfsStops,
  inaturalistObservations,
  ipawsAlerts,
  jplCloseApproaches,
  ndbcLatest,
  neracoosPlatforms,
  openWatersVessels,
  parseTripUpdates,
  parseVehiclePositions,
  upcomingLaunches,
  vehiclePositions,
} from '../src/index.ts';
import { mockIo, NOW } from './mock.ts';

function varint(n: number): Buffer {
  const out: number[] = [];
  let v = n >>> 0;
  while (v > 127) { out.push((v & 127) | 128); v >>>= 7; }
  out.push(v);
  return Buffer.from(out);
}

function key(field: number, wt: number): Buffer {
  return varint((field << 3) | wt);
}

function ld(field: number, body: Buffer): Buffer {
  return Buffer.concat([key(field, 2), varint(body.length), body]);
}

function f32(field: number, n: number): Buffer {
  const buf = Buffer.alloc(4);
  buf.writeFloatLE(n);
  return Buffer.concat([key(field, 5), buf]);
}

function vint(field: number, n: number): Buffer {
  return Buffer.concat([key(field, 0), varint(n)]);
}

function str(field: number, s: string): Buffer {
  return ld(field, Buffer.from(s));
}

function vehicleFeed(): Buffer {
  const pos = Buffer.concat([f32(1, 35.05), f32(2, -85.31), f32(3, 90)]);
  const trip = Buffer.concat([str(1, 'trip-1'), str(5, '4')]);
  const desc = str(1, 'bus-9');
  const vehicle = Buffer.concat([ld(1, trip), ld(2, pos), vint(5, Math.floor(NOW / 1000)), ld(8, desc)]);
  const entity = ld(4, vehicle);
  const header = vint(3, Math.floor(NOW / 1000));
  return Buffer.concat([ld(1, header), ld(2, entity)]);
}

function tripFeed(): Buffer {
  const arr = vint(2, Math.floor(NOW / 1000) + 300);
  const stu = Buffer.concat([ld(2, arr), str(4, 'stop-1')]);
  const trip = Buffer.concat([str(1, 'trip-1'), str(5, '4')]);
  const tu = Buffer.concat([ld(1, trip), ld(2, stu)]);
  const entity = ld(3, tu);
  return ld(2, entity);
}

function storedZip(files: Record<string, string>): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const data = deflateRawSync(Buffer.from(text));
    const nameBuf = Buffer.from(name);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(Buffer.byteLength(text), 22);
    local.writeUInt16LE(nameBuf.length, 26);
    const localFull = Buffer.concat([local, nameBuf, data]);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(Buffer.byteLength(text), 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(localFull);
    centrals.push(Buffer.concat([central, nameBuf]));
    offset += localFull.length;
  }
  const dir = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 8);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, dir, end]);
}

const bounds = { south: 34.96, west: -85.5, north: 35.18, east: -85.12 };

describe('sensor capabilities', () => {
  it('parses GTFS-realtime vehicles and trip updates', () => {
    const vehicles = parseVehiclePositions(vehicleFeed(), { now: () => NOW, bounds });
    expect(vehicles.vehicles[0]?.vehicleId).toBe('bus-9');
    expect(vehicles.vehicles[0]?.route).toBe('4');
    const trips = parseTripUpdates(tripFeed(), { now: () => NOW });
    expect(trips.trips[0]?.stops[0]?.stop).toBe('stop-1');
  });

  it('fetches GTFS-realtime from a caller URL', async () => {
    const io = mockIo({ 'vehicles.pb': vehicleFeed() });
    const rec = await vehiclePositions({ url: 'https://example.test/vehicles.pb', ...io, bounds });
    expect(rec.vehicles).toHaveLength(1);
  });

  it('reads GTFS stops from a zip URL', async () => {
    const zip = storedZip({ 'stops.txt': 'stop_id,stop_name,stop_lat,stop_lon,location_type\n1,Main,35.05,-85.31,0\n' });
    const io = mockIo({ 'gtfs.zip': zip });
    const stops = await gtfsStops({ url: 'https://example.test/gtfs.zip', bounds, ...io });
    expect(stops[0]?.id).toBe('1');
  });

  it('maps adsb.fi aircraft', async () => {
    const io = mockIo({
      'opendata.adsb.fi': { now: NOW, aircraft: [{ hex: 'abc123', lat: 35.04, lon: -85.2, flight: 'DAL123 ', seen_pos: 2, alt_baro: 1200 }] },
    });
    const snap = await adsbFiAircraft({ lat: 35.04, lon: -85.2, nm: 40, ...io });
    expect(snap.via).toBe('adsb.fi');
    expect(snap.aircraft[0]?.hex).toBe('abc123');
    expect(snap.aircraft[0]?.flight).toBe('DAL123');
  });

  it('maps Open Waters vessels', async () => {
    const io = mockIo({
      'ais.openwaters.io': {
        type: 'FeatureCollection',
        features: [{ id: '367123456', geometry: { coordinates: [-85.3, 35.05] }, properties: { mmsi: 367123456, seen: '2026-12-20T17:59:00Z', name: 'TEST', sog: 4 } }],
      },
    });
    const rows = await openWatersVessels({ bounds, ...io });
    expect(rows[0]?.mmsi).toBe('367123456');
  });

  it('maps iNaturalist and eBird observations', async () => {
    const inat = mockIo({
      'iconic_taxa=Aves': { total_results: 1, results: [{ id: 9, time_observed_at: '2026-12-20T12:00:00Z', location: '35.05,-85.31', taxon: { name: 'Cardinalis cardinalis', preferred_common_name: 'Northern Cardinal', iconic_taxon_name: 'Aves' }, photos: [] }] },
      'iconic_taxa=Plantae': { total_results: 0, results: [] },
    });
    const wildlife = await inaturalistObservations({ bounds, ...inat });
    expect(wildlife.observations[0]?.name).toBe('Northern Cardinal');

    const birds = mockIo({
      'recent/notable': [{ speciesCode: 'norcar', comName: 'Northern Cardinal', sciName: 'Cardinalis cardinalis', locId: 'L1', locName: 'Park', obsDt: '2026-12-20 11:00', lat: 35.05, lng: -85.31 }],
      'obs/geo/recent': [{ speciesCode: 'norcar', comName: 'Northern Cardinal', sciName: 'Cardinalis cardinalis', locId: 'L1', locName: 'Park', obsDt: '2026-12-20 11:00', lat: 35.05, lng: -85.31 }],
    });
    const rows = await ebirdObservations({ at: { lat: 35.05, lon: -85.31 }, tz: 'America/New_York', apiKey: 'k', bounds, ...birds });
    expect(rows[0]?.notable).toBe(true);
  });

  it('maps CelesTrak, JPL, and launches', async () => {
    const sky = mockIo({
      'GROUP=stations': [{ NORAD_CAT_ID: 25544, OBJECT_NAME: 'ISS', EPOCH: '2026-12-20T12:00:00.000', MEAN_MOTION: 15.5, ECCENTRICITY: 0.0001, INCLINATION: 51.6, RA_OF_ASC_NODE: 1, ARG_OF_PERICENTER: 2, MEAN_ANOMALY: 3, BSTAR: 0 }],
      'GROUP=visual': [],
      'cad.api': { fields: ['des', 'cd', 'dist', 'h', 'v_rel', 't_sigma_f'], data: [['2026 AA', '2026-Dec-21 12:00', '0.01', '22', '10', '1']] },
      'launches/upcoming': { results: [{ id: 'l1', name: 'Test', net: '2026-12-21T00:00:00Z', pad: { name: 'SLC', latitude: '28.5', longitude: '-80.6' } }] },
    });
    expect((await celestrakElements(sky))[0]?.norad).toBe(25544);
    expect((await jplCloseApproaches(sky))[0]?.designation).toBe('2026 AA');
    expect((await upcomingLaunches(sky))[0]?.name).toBe('Test');
  });

  it('maps NDBC, NERACOOS, ArcGIS, Caltrans, and IPAWS', async () => {
    const water = mockIo({
      'latest_obs': '#STN LAT LON YY MM DD hh mm WDIR WSPD GST WVHT DPD APD MWD PRES PTDY ATMP WTMP DEWP VIS TIDE\n#text\n44013 42.35 -70.69 2026 12 20 17 50 180 5 6 1.2 8 MM 180 1012 MM 4 6 MM MM MM\n',
      'activestations.xml': '<station id="44013" name="Boston"/>',
      'platforms': { features: [{ id: 'A01', geometry: { coordinates: [-70.5, 42.5] }, properties: { station_name: 'A01', readings: [{ value: 7, time: '2026-12-20T17:00:00Z', type: 'Observation', data_type: { long_name: 'Water Temperature', units: 'celsius' } }] } }] },
    });
    expect((await ndbcLatest({ bounds: { south: 42, west: -71, north: 43, east: -70 }, ...water }))[0]?.station).toBe('44013');
    expect((await neracoosPlatforms({ bounds: { south: 42, west: -71, north: 43, east: -70 }, ...water }))[0]?.station).toBe('A01');

    const gis = mockIo({
      'FeatureServer': { features: [{ attributes: { ID: '9', EVENT_TYPE: 'Crash' }, geometry: { x: -85.3, y: 35.05 } }] },
      'MapServer': { features: [{ attributes: { ID: '9', EVENT_TYPE: 'Crash' }, geometry: { x: -85.3, y: 35.05 } }] },
      'lcsStatus': { data: [{ lcs: { index: '1', location: { begin: { beginLatitude: '33.95', beginLongitude: '-118.34', beginRoute: '105' } }, closure: { closureID: 'C1', typeOfClosure: 'Lane' }, recordTimestamp: { recordDate: '2026-12-20', recordTime: '10:00' } } }] },
      IpawsArchivedAlerts: { value: [{ identifier: 'a1', sender: 'fema', sent: '2026-12-20T12:00:00Z', msgType: 'Alert', info: [{ event: 'Test', headline: 'Hello' }] }] },
    });
    expect((await arcgisFeatures({ url: 'https://example.test/FeatureServer/0/query', bounds, ...gis }))[0]?.attributes.ID).toBe('9');
    expect((await arcgisFeatures({ source: 'tdot', bounds, ...gis }))[0]?.attributes.ID).toBe('9');
    expect((await arcgisFeatures({ source: 'gdot', layer: 'planned', bounds, ...gis }))[0]?.attributes.ID).toBe('9');
    expect((await arcgisFeatures({ source: 'chattanoogaPermits', bounds, ...gis }))[0]?.citation.provider).toBe('chattanoogaPermits');
    expect((await arcgisFeatures({ source: 'mtcMobilityHubs', bounds, ...gis }))[0]?.citation.provider).toBe('mtcMobilityHubs');
    const southWoodford = parseDmsPair('51° 35\' 33.54" N, 0° 1\' 41.92" E');
    expect(southWoodford?.lat).toBeCloseTo(51.59265, 5);
    expect(southWoodford?.lon).toBeCloseTo(0.028311, 5);
    const hubsCsv = [
      '"Name of Hub";"Short Description";City;Country;Coordinates;Networks',
      '"South Woodford Hub";"Car club bay";"London";"United Kingdom";"51° 35\' 33.54"" N, 0° 1\' 41.92"" E";"Networks/eHubs"',
      '"Am Glockenbach";"Carsharing";"Munich";"Germany";"48° 7\' 35.33"" N, 11° 33\' 59.00"" E";',
    ].join('\n');
    expect(parseSmartHubsCsv(hubsCsv, { bounds, now: () => NOW }).map((row) => row.name)).toEqual([]);
    const london = { south: 51.3, west: -0.51, north: 51.68, east: 0.12 };
    expect(parseSmartHubsCsv(hubsCsv, { bounds: london, now: () => NOW })[0]).toMatchObject({
      name: 'South Woodford Hub',
      city: 'London',
      citation: { provider: 'smartHubs' },
    });
    expect((await smartHubs({ bounds: london, ...mockIo({ smartmobilityhubs: hubsCsv }) }))[0]?.name).toBe('South Woodford Hub');
    expect((await caltransClosures({ url: 'https://example.test/lcsStatus.json', tz: 'America/Los_Angeles', ...gis }))[0]?.closureId).toBe('C1');
    expect((await caltransClosures({ district: 7, tz: 'America/Los_Angeles', ...gis }))[0]?.closureId).toBe('C1');
    expect((await ipawsAlerts(gis))[0]?.event).toBe('Test');
  });

  it('reads ERDDAP tabledap rows and CKAN datastore records', async () => {
    const csv = [
      'time,sea_water_temperature',
      'UTC,°C',
      '2026-12-20T16:00:00Z,NaN',
      '2026-12-20T17:00:00Z,17.8',
    ].join('\n');
    const rows = await erddapTable({
      dataset: 'monterey-bay-aquarium-seawate',
      columns: ['time', 'sea_water_temperature'],
      since: '2026-12-18T00:00:00.000Z',
      ...mockIo({ 'monterey-bay-aquarium-seawate.csv': csv }),
    });
    expect(lastFinite(rows, 'sea_water_temperature')).toEqual({ v: 17.8, t: '2026-12-20T17:00:00Z' });
    const beaches = await ckanDatastoreSearch({
      resource: 'stations',
      filters: { County: 'Monterey' },
      ...mockIo({ datastore_search: { success: true, result: { records: [{ Station_id: 1, Beach_Name: 'Del Monte Beach' }] } } }),
    });
    expect(beaches[0]?.Beach_Name).toBe('Del Monte Beach');
  });
});

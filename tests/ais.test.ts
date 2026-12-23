import { describe, expect, it } from 'vitest';
import { adsbFiAircraft, openWatersVessels, parseAisStreamMessage, saneShipSize, shipMmsi } from '../src/index.ts';
import { mockIo, NOW } from './mock.ts';

const bounds = { south: 51.49, west: -0.02, north: 51.52, east: 0.03 };

describe('AIS ship size', () => {
  it('keeps a Clipper length and drops a 512 m hull with no ship type', () => {
    expect(saneShipSize(32, 7, 40)).toEqual({ length: 32, beam: 7 });
    expect(saneShipSize(512, 64)).toEqual({ length: undefined, beam: 64 });
    expect(saneShipSize(254, 33, 51)).toEqual({ length: undefined, beam: 33 });
  });

  it('drops an impossible Open Waters length', async () => {
    const io = mockIo({
      'ais.openwaters.io': {
        type: 'FeatureCollection',
        features: [
          { id: '232008821', geometry: { coordinates: [0.0055, 51.5078] }, properties: { mmsi: 232008821, seen: '2026-12-20T17:59:00Z', name: 'JUPITER CLIPPER', type: 40, length: 32, beam: 7 } },
          { id: '235053188', geometry: { coordinates: [0.0057, 51.5077] }, properties: { mmsi: 235053188, seen: '2026-12-20T17:59:00Z', name: 'HURRICANE CLIPPER', length: 512, beam: 64 } },
        ],
      },
    });
    const rows = await openWatersVessels({ bounds, ...io });
    expect(rows.find((v) => v.name === 'JUPITER CLIPPER')).toMatchObject({ length: 32, beam: 7, type: 40 });
    expect(rows.find((v) => v.name === 'HURRICANE CLIPPER')?.length).toBeUndefined();
    expect(rows.find((v) => v.name === 'HURRICANE CLIPPER')?.beam).toBe(64);
  });

  it('drops an impossible AIS stream dimension', () => {
    const parsed = parseAisStreamMessage({
      MessageType: 'ShipStaticData',
      MetaData: { MMSI: 235053188, time_utc: '2026-12-20 17:59:00 +0000 UTC' },
      Message: { ShipStaticData: { Valid: true, Name: 'HURRICANE CLIPPER', Type: 0, Dimension: { A: 409, B: 103, C: 39, D: 25 } } },
    }, Date.parse('2026-12-20T18:00:00Z'));
    expect(parsed).toMatchObject({ mmsi: '235053188', kind: 'static', name: 'HURRICANE CLIPPER' });
    expect(parsed && 'length' in parsed ? parsed.length : undefined).toBeUndefined();
  });
});

describe('AIS motion and identity', () => {
  it('keeps ship MMSIs and rejects aids, SARTs, and shore stations', () => {
    expect(shipMmsi('232008821')).toBe(true);
    expect(shipMmsi('974019216')).toBe(false);
    expect(shipMmsi('003669999')).toBe(false);
  });

  it('drops unavailable Open Waters motion, draught, and non-ship MMSIs', async () => {
    const io = mockIo({
      'ais.openwaters.io': {
        type: 'FeatureCollection',
        features: [
          { id: '232008821', geometry: { coordinates: [0.0055, 51.5078] }, properties: { mmsi: 232008821, seen: '2026-12-20T17:59:00Z', name: 'JUPITER CLIPPER', sog: 0, cog: 12, heading: 14, nav_status: 0, draught: 2.1 } },
          { id: '235053188', geometry: { coordinates: [0.0057, 51.5077] }, properties: { mmsi: 235053188, seen: '2026-12-20T17:59:00Z', name: 'HURRICANE CLIPPER', sog: 102.3, cog: 360, heading: 511, nav_status: 15, draught: 40 } },
          { id: '974019216', geometry: { coordinates: [-0.0129, 51.501] }, properties: { mmsi: 974019216, seen: '2026-12-20T17:59:00Z', name: 'SART' } },
          { id: '232000001', geometry: { coordinates: [0.01, 91] }, properties: { mmsi: 232000001, seen: '2026-12-20T17:59:00Z', name: 'NOWHERE' } },
        ],
      },
    });
    const rows = await openWatersVessels({ bounds, ...io });
    expect(rows.map((v) => v.mmsi)).toEqual(['232008821', '235053188']);
    expect(rows[0]).toMatchObject({ sog: 0, cog: 12, heading: 14, nav: 0, draught: 2.1 });
    expect(rows[1]?.sog).toBeUndefined();
    expect(rows[1]?.cog).toBeUndefined();
    expect(rows[1]?.heading).toBeUndefined();
    expect(rows[1]?.nav).toBeUndefined();
    expect(rows[1]?.draught).toBeUndefined();
  });

  it('drops an AIS stream position with unavailable coordinates or motion', () => {
    const now = Date.parse('2026-12-20T18:00:00Z');
    expect(parseAisStreamMessage({
      MessageType: 'PositionReport',
      MetaData: { MMSI: 974019216, time_utc: '2026-12-20 17:59:00 +0000 UTC' },
      Message: { PositionReport: { Latitude: 51.5, Longitude: 0.01, Sog: 1, Cog: 10, TrueHeading: 10 } },
    }, now)).toBeUndefined();
    expect(parseAisStreamMessage({
      MessageType: 'PositionReport',
      MetaData: { MMSI: 232008821, time_utc: '2026-12-20 17:59:00 +0000 UTC' },
      Message: { PositionReport: { Latitude: 91, Longitude: 181, Sog: 1 } },
    }, now)).toBeUndefined();
    const parsed = parseAisStreamMessage({
      MessageType: 'PositionReport',
      MetaData: { MMSI: 232008821, time_utc: '2026-12-20 17:59:00 +0000 UTC' },
      Message: { PositionReport: { Latitude: 51.5078, Longitude: 0.0055, Sog: 102.3, Cog: 360, TrueHeading: 511, NavigationalStatus: 15 } },
    }, now);
    expect(parsed).toMatchObject({ mmsi: '232008821', kind: 'position', lat: 51.5078, lon: 0.0055 });
    expect(parsed && 'sog' in parsed ? parsed.sog : undefined).toBeUndefined();
    expect(parsed && 'cog' in parsed ? parsed.cog : undefined).toBeUndefined();
    expect(parsed && 'heading' in parsed ? parsed.heading : undefined).toBeUndefined();
    expect(parsed && 'nav' in parsed ? parsed.nav : undefined).toBeUndefined();
  });
});

describe('ADS-B position and heading', () => {
  it('drops aircraft with no usable position and treats heading 361 as missing', async () => {
    const io = mockIo({
      'opendata.adsb.fi': {
        now: NOW,
        aircraft: [
          { hex: 'abc123', lat: 35.04, lon: -85.2, flight: 'DAL123', track: 361, true_heading: 361 },
          { hex: 'def456', flight: 'AAL1', track: 90 },
          { hex: 'fedcba', lat: 91, lon: -85.2, track: 45 },
        ],
      },
    });
    const snap = await adsbFiAircraft({ lat: 35.04, lon: -85.2, nm: 40, ...io });
    expect(snap.aircraft).toHaveLength(1);
    expect(snap.aircraft[0]?.hex).toBe('abc123');
    expect(snap.aircraft[0]?.track).toBeUndefined();
    expect(snap.aircraft[0]?.trueHeading).toBeUndefined();
  });
});


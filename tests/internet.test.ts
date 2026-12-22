import { describe, expect, it } from 'vitest';
import {
  cloudflareRadarOutages,
  iodaOutages,
  iodaSignals,
  normalizeAsn,
  parseAtlasProbeCensus,
  parseCloudflareRadarOutages,
  parseIodaOutages,
  parseIodaSignals,
  parseRipestatRouting,
  ripeAtlasProbes,
  ripestatRouting,
} from '../src/index.ts';
import { mockIo, NOW } from './mock.ts';

const BOUNDS = { south: 42.15, west: -71.34, north: 42.58, east: -70.74 };

describe('internet outage feeds', () => {
  it('parses Cloudflare Radar annotations and requires a token', async () => {
    const raw = {
      result: {
        annotations: [{
          id: 'out-1',
          startDate: '2026-12-20T12:00:00Z',
          endDate: '2026-12-20T14:00:00Z',
          scope: 'Massachusetts',
          description: 'Regional connectivity drop',
          locations: ['US'],
          asns: [3, '1742'],
          outage: { outageCause: 'POWER_OUTAGE', outageType: 'REGIONAL' },
        }],
      },
    };
    const parsed = parseCloudflareRadarOutages(raw, NOW);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.id).toBe('cloudflare-radar:out-1');
    expect(parsed[0]?.durationSec).toBe(7200);
    expect(parsed[0]?.asns).toEqual([3, 1742]);
    expect(parsed[0]?.cause).toBe('POWER_OUTAGE');
    await expect(cloudflareRadarOutages({ token: '', ...mockIo({}) })).rejects.toThrow(/token required/);
    const rows = await cloudflareRadarOutages({
      token: 'radar-read',
      location: 'US',
      ...mockIo({ '/radar/annotations/outages': raw }),
    });
    expect(rows[0]?.title).toBe('Massachusetts');
    expect(rows[0]?.citation.provider).toBe('cloudflareRadar');
  });

  it('parses IODA outages and latest reachability signals', async () => {
    const events = {
      data: [{
        location: 'region/4408',
        location_name: 'Massachusetts',
        start: NOW / 1000 - 3600,
        duration: 1800,
        datasource: 'bgp',
        method: 'median',
        score: 12000,
      }],
    };
    const signals = {
      data: [[{
        entityType: 'region',
        entityCode: '4408',
        entityName: 'Massachusetts',
        datasource: 'bgp',
        from: NOW / 1000 - 7200,
        until: NOW / 1000,
        step: 1800,
        values: [100, null, 88],
      }, {
        datasource: 'ping-slash24',
        from: NOW / 1000 - 3600,
        step: 1800,
        values: [40, 36],
      }, {
        datasource: 'merit-nt',
        from: NOW / 1000 - 3600,
        step: 1800,
        values: [12, 9],
      }]],
    };
    const outages = parseIodaOutages(events, { entityType: 'region', entityCode: '4408' });
    expect(outages[0]?.location).toBe('Massachusetts');
    expect(outages[0]?.durationSec).toBe(1800);
    expect(outages[0]?.url).toContain('/region/4408');
    const reach = parseIodaSignals(signals, { entityType: 'region', entityCode: '4408' }, NOW);
    expect(reach.bgpPrefixes24).toBe(88);
    expect(reach.activeBlocks24).toBe(36);
    expect(reach.telescope).toBe(9);
    const io = mockIo({
      '/outages/events': events,
      '/signals/raw/region/4408': signals,
    });
    expect((await iodaOutages({ entityType: 'region', entityCode: '4408', ...io }))[0]?.signal).toBe('bgp');
    expect((await iodaSignals({ entityType: 'region', entityCode: '4408', ...io })).name).toBe('Massachusetts');
    await expect(iodaOutages({ entityType: 'region', entityCode: '  ', ...io })).rejects.toThrow(/entityCode required/);
  });

  it('counts RIPE Atlas probes without reading descriptions', async () => {
    const online = {
      count: 3,
      results: [
        { id: 1, asn_v4: 3, is_anchor: true, status_since: NOW / 1000 - 86400, description: 'secret host' },
        { id: 2, asn_v4: 1742, is_anchor: false, status_since: NOW / 1000 - 1000 },
        { id: 3, asn_v4: 3, is_anchor: false, status_since: NOW / 1000 - 1000 },
      ],
    };
    const offline = {
      count: 2,
      results: [
        { id: 4, asn_v4: 111, is_anchor: false, status_since: NOW / 1000 - 600 },
        { id: 5, asn_v4: 156, is_anchor: false, status_since: NOW / 1000 - 7200 },
      ],
    };
    const census = parseAtlasProbeCensus(online, offline, NOW);
    expect(census.online).toBe(3);
    expect(census.offline).toBe(2);
    expect(census.droppedLastHour).toBe(1);
    expect(census.networks).toBe(2);
    expect(census.anchors).toBe(1);
    expect(JSON.stringify(census)).not.toContain('secret host');
    const fetched = await ripeAtlasProbes({
      bounds: BOUNDS,
      ...mockIo({
        'status=1': online,
        'status=2': offline,
      }),
    });
    expect(fetched.droppedLastHour).toBe(1);
  });

  it('parses RIPEstat routing visibility for a normalized ASN', async () => {
    expect(normalizeAsn('as3')).toBe('AS3');
    expect(normalizeAsn(1742)).toBe('AS1742');
    expect(() => normalizeAsn('MIT')).toThrow(/invalid ASN/);
    const raw = {
      data: {
        query_time: '2026-12-20 18:00:00',
        visibility: { v4: { ris_peers_seeing: 40, total_ris_peers: 100 } },
        announced_space: { v4: { prefixes: 12 } },
        observed_neighbours: 8,
      },
    };
    const parsed = parseRipestatRouting(raw, 'AS3', NOW);
    expect(parsed.visibleShare).toBe(0.4);
    expect(parsed.prefixes4).toBe(12);
    expect(parsed.url).toContain('/AS3');
    const fetched = await ripestatRouting({
      asn: 'AS3',
      ...mockIo({ 'routing-status': raw }),
    });
    expect(fetched.asn).toBe('AS3');
    expect(fetched.neighbours).toBe(8);
  });
});

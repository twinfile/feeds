import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CAPABILITIES, SOURCES, listCapabilities } from '../src/index.ts';

describe('source catalog', () => {
  it('loads FIRMS USA feeds from data/sources.yml', () => {
    expect(SOURCES.firms.usa.length).toBeGreaterThan(0);
    expect(SOURCES.firms.usa.every((url) => url.startsWith('https://'))).toBe(true);
    expect(SOURCES.gbfs.systems.bluebikes?.info).toContain('gbfs.lyft.com');
    expect(SOURCES.gbfs.systems.bayWheels?.info).toContain('gbfs/2.3/bay');
    expect(SOURCES.gbfs.systems.santaCruzBcycle?.info).toContain('bcycle_santacruz');
    expect(SOURCES.gbfs.systems.careemBike?.info).toContain('careem.publicbikesystem.net');
    expect(SOURCES.gtfs.agencies.delhiBuses?.vehicles).toContain('delhi-buses');
    expect(SOURCES.tfl.bikePoint).toContain('BikePoint');
    expect(SOURCES.metoffice.warningsRss).toContain('{region}');
    expect(SOURCES.eaFlood.latest).toContain('{measure}');
    expect(SOURCES['open-meteo'].marine).toContain('marine-api.open-meteo.com');
    expect(SOURCES.gtfs.agencies.carta?.zip).toContain('gocarta');
    expect(SOURCES.gtfs.agencies.mst?.vehicles).toContain('gtfs.mst.org');
    expect(SOURCES.gtfs.agencies.scmtd?.vehicles).toContain('rt.scmetro.org');
    expect(SOURCES.cencoos.tabledap).toContain('erddap.cencoos.org');
    expect(SOURCES.caBeaches.search).toContain('datastore_search');
    expect(SOURCES.gtfs.agencies.bart?.tripUpdates).toContain('api.bart.gov');
    expect(SOURCES.gtfs.agencies.muni?.zip).toContain('sfmta.com');
    expect(SOURCES.sf511.vehicles).toContain('{apiKey}');
    expect(SOURCES.caltrans.lcs).toContain('{district}');
    expect(SOURCES.firms.world.length).toBeGreaterThan(0);
    expect(SOURCES.tdot.urlField).toBe('events');
    expect(SOURCES.mtcMobilityHubs.urlField).toBe('hubs');
    expect(SOURCES.smartHubs.csv).toContain('smartmobilityhubs');
    expect(SOURCES.neracoos.skipIds).toContain('BHBM3');
    const nas: string = SOURCES.faa.nasStatus;
    const rss: string = SOURCES.universalHub.rss;
    const summary: string = SOURCES.wikipedia.restSummary;
    expect(nas.startsWith('https://')).toBe(true);
    expect(rss.startsWith('https://')).toBe(true);
    expect(summary).toContain('{title}');
    expect(SOURCES.glofas.wfs).toContain('globalfloods');
    expect(SOURCES.sourceCoop.object).toContain('{account}');
    expect(SOURCES.mobilityDatabase.feedsCsv).toContain('mobilitydatabase');
    expect(SOURCES.census.acs5).toContain('{year}');
    expect(SOURCES.lodes.wac).toContain('{state}');
    expect(SOURCES.s3.list).toContain('{bucket}');
    expect(SOURCES.worldpop.constrained).toContain('{iso3}');
    expect(SOURCES.fcc.tvQuery).toContain('tvq');
  });

  it('keeps source URLs out of library code', () => {
    const root = join(import.meta.dirname, '../src');
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, name.name);
        if (name.isDirectory()) walk(path);
        else if (name.name.endsWith('.ts') && name.name !== 'catalog-data.ts') files.push(path);
      }
    };
    walk(root);
    const hits = files.flatMap((path) => {
      const text = readFileSync(path, 'utf8');
      return [...text.matchAll(/https?:\/\/[^\s'"`)]+/g)].map((m) => `${path}: ${m[0]}`);
    }).filter((row) => !row.includes('github.com/twinfile/feeds'));
    expect(hits).toEqual([]);
  });

  it('tags every capability with a domain and a time window', () => {
    expect(CAPABILITIES.length).toBeGreaterThan(0);
    expect(listCapabilities({ kind: 'capability' }).every((row) => row.tags.includes('present') || row.tags.includes('future') || row.tags.includes('past'))).toBe(true);
  });
});

import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
  aggregateLodesWacLines,
  censusTableRows,
  countyAcsMobility,
  countyFipsFromWGeocode,
  countyIrsMigration,
  countyLodesJobs,
  countyPepMigration,
  mergeIrsInflowOutflow,
  parseCountyAcsMobilityRow,
  parseCountyPepMigrationRow,
  parseIrsInflowCsv,
  parseIrsOutflowCsv,
  parseSviTracts,
  parseZipDemographics,
  sviTracts,
  zipDemographics,
} from '../src/index.ts';
import { mockIo, NOW } from './mock.ts';

describe('civic demographics and migration', () => {
  it('parses ACS, PEP, IRS, LODES, and SVI rows', () => {
    expect(censusTableRows([['NAME', 'state'], ['Jefferson', '01']])).toEqual([
      { NAME: 'Jefferson', state: '01' },
    ]);
    expect(
      parseZipDemographics('37402', {
        B01001_001E: '1000',
        B19013_001E: '55000',
        B25064_001E: '1200',
        B01002_001E: '36',
        B25003_001E: '400',
        B25003_003E: '160',
        B02001_001E: '1000',
        B02001_002E: '600',
        B02001_003E: '250',
        B02001_005E: '40',
        B03003_001E: '1000',
        B03003_003E: '80',
        C16001_001E: '900',
        C16001_003E: '70',
        C16001_021E: '10',
        B25010_001E: '2.4',
        B15003_001E: '700',
        B15003_022E: '80',
        B15003_023E: '40',
        B15003_024E: '20',
        B15003_025E: '10',
        B11005_001E: '400',
        B11005_002E: '120',
        B08301_001E: '500',
        B08301_003E: '350',
        B08301_004E: '40',
        B08301_010E: '20',
        B08301_021E: '50',
        B28011_001E: '400',
        B28011_002E: '300',
        B28011_004E: '40',
        B28011_008E: '20',
        B28001_001E: '400',
        B28001_005E: '40',
        B28001_006E: '280',
        B28001_011E: '8',
        B08201_001E: '400',
        B08201_002E: '40',
        B08201_003E: '160',
        B08201_004E: '140',
        B08201_005E: '40',
        B08201_006E: '20',
      }, NOW),
    ).toMatchObject({
      id: 'census:zip:37402',
      zip: '37402',
      totalPopulation: 1000,
      medianHouseholdIncome: 55000,
      renterOccupiedPct: 40,
      topEthnicity: 'white',
      topLanguage: 'Spanish',
    });
    expect(
      parseCountyPepMigrationRow({
        state: '48',
        county: '113',
        POPESTIMATE: '1000',
        DOMESTICMIG: '25',
        INTERNATIONALMIG: '5',
      }),
    ).toEqual({
      fips: '48113',
      pop: 1000,
      domesticMig: 25,
      internationalMig: 5,
      netMig: 30,
    });
    expect(
      parseCountyAcsMobilityRow({
        state: '01',
        county: '045',
        B07003_001E: '10000',
        B07003_004E: '8000',
        B07003_010E: '500',
        B07003_013E: '300',
        B07003_016E: '100',
      }),
    ).toEqual({ fips: '01045', pop: 10000, sameHouse: 8000, inbound: 900 });
    const inflow = parseIrsInflowCsv(
      'y2_statefips,y2_countyfips,y1_statefips,y1_countyfips,n1\n01,001,02,003,100\n01,001,04,005,40\n',
    );
    const outflow = parseIrsOutflowCsv(
      'y1_statefips,y1_countyfips,y2_statefips,y2_countyfips,n1\n01,001,02,003,40\n',
    );
    expect(mergeIrsInflowOutflow(inflow, outflow)).toEqual([
      { fips: '01001', inflowReturns: 140, outflowReturns: 40, netReturns: 100 },
    ]);
    expect(countyFipsFromWGeocode('481130001011')).toBe('48113');
    expect(
      aggregateLodesWacLines(
        ['w_geocode,C000,CA01', '481130001011,10,0', '481130001012,5,0', '481390001011,3,0'],
        '2022',
      ),
    ).toEqual([
      { fips: '48113', totalJobs: 15, vintage: '2022' },
      { fips: '48139', totalJobs: 3, vintage: '2022' },
    ]);
    expect(
      parseSviTracts(
        'FIPS,ST_ABBR,COUNTY,LOCATION,RPL_THEMES,RPL_THEME1,RPL_THEME2,RPL_THEME3,RPL_THEME4\n47037,TN,Davidson,Nashville,0.41,0.2,0.3,0.4,0.5\n',
      ),
    ).toEqual([
      {
        geoid: '47037',
        state: 'TN',
        county: 'Davidson',
        location: 'Nashville',
        rplThemes: 0.41,
        rplTheme1: 0.2,
        rplTheme2: 0.3,
        rplTheme3: 0.4,
        rplTheme4: 0.5,
      },
    ]);
  });

  it('fetches normalized civic capabilities through mocked providers', async () => {
    const zipTable = [
      ['B01001_001E', 'B19013_001E', 'zip code tabulation area'],
      ['1200', '61000', '37402'],
    ];
    const pepTable = [
      ['NAME', 'DOMESTICMIG', 'INTERNATIONALMIG', 'NETMIG', 'state', 'county'],
      ['Harris County', '25', '5', '30', '48', '113'],
    ];
    const acsMobility = [
      ['NAME', 'B07003_001E', 'B07003_004E', 'B07003_010E', 'B07003_013E', 'B07003_016E', 'state', 'county'],
      ['Autauga County', '10000', '8000', '500', '300', '100', '01', '045'],
    ];
    const lodesCsv = 'w_geocode,C000\n470370001011,12\n';
    const io = mockIo({
      'acs/acs5': (url) => (url.includes('B07003_001E') ? acsMobility : zipTable),
      'pep/components': pepTable,
      'countyinflow2223.csv': 'y2_statefips,y2_countyfips,y1_statefips,y1_countyfips,n1\n01,001,02,003,100\n',
      'countyoutflow2223.csv': 'y1_statefips,y1_countyfips,y2_statefips,y2_countyfips,n1\n01,001,02,003,40\n',
      'tn_wac_S000_JT00_2022.csv.gz': gzipSync(Buffer.from(lodesCsv)),
      'SVI_2022_US.csv':
        'FIPS,ST_ABBR,COUNTY,LOCATION,RPL_THEMES,RPL_THEME1,RPL_THEME2,RPL_THEME3,RPL_THEME4\n47037,TN,Davidson,Nashville,0.41,0.2,0.3,0.4,0.5\n',
    });
    await expect(zipDemographics({ zip: '37402', ...io })).resolves.toMatchObject({
      zip: '37402',
      totalPopulation: 1200,
      medianHouseholdIncome: 61000,
    });
    await expect(countyPepMigration(io)).resolves.toEqual([
      { fips: '48113', pop: 0, domesticMig: 25, internationalMig: 5, netMig: 30 },
    ]);
    await expect(countyAcsMobility(io)).resolves.toEqual([
      { fips: '01045', pop: 10000, sameHouse: 8000, inbound: 900 },
    ]);
    await expect(countyIrsMigration(io)).resolves.toEqual([
      { fips: '01001', inflowReturns: 100, outflowReturns: 40, netReturns: 60 },
    ]);
    await expect(countyLodesJobs({ year: 2022, states: ['TN'], ...io })).resolves.toEqual([
      { fips: '47037', totalJobs: 12, vintage: '2022' },
    ]);
    await expect(sviTracts(io)).resolves.toMatchObject([{ geoid: '47037', rplThemes: 0.41 }]);
  });
});

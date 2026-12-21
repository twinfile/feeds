import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseMetar, parseNwsObservation, weatherForecast, weatherNow, fromWmo } from '../src/index.ts';
import { mockIo, NOW } from './mock.ts';

const here = dirname(fileURLToPath(import.meta.url));
const fixture = (name: string) => JSON.parse(readFileSync(join(here, 'fixtures', name), 'utf8')) as unknown;
const at = { lat: 35.0456, lon: -85.3097 };

describe('weather parsers', () => {
  it('maps WMO codes to scene conditions', () => {
    expect(fromWmo(95, 1)).toBe('thunder');
    expect(fromWmo(71, 1)).toBe('snow');
    expect(fromWmo(61, 1)).toBe('rain');
    expect(fromWmo(3, 0.8)).toBe('cloudy');
    expect(fromWmo(0, 0.1)).toBe('clear');
  });

  it('reads an NWS station observation into SI units', () => {
    const obs = parseNwsObservation(fixture('nws-kcha.json'));
    expect(obs?.tempC).toBe(8.3);
    expect(obs?.windMps).toBeCloseTo(14.8 / 3.6, 5);
    expect(obs?.pressureHpa).toBeCloseTo(1018.2, 5);
    expect(obs?.layers[0]?.amount).toBe(0.75);
  });

  it('reads a METAR and converts knots and feet', () => {
    const obs = parseMetar((fixture('metar-kcha.json') as unknown[])[0]);
    expect(obs?.tempC).toBe(8);
    expect(obs?.windMps).toBeCloseTo(8 * 0.514444, 5);
    expect(obs?.layers[0]?.baseM).toBeCloseTo(5900 * 0.3048, 5);
  });
});

describe('weatherNow', () => {
  it('prefers a fresh station observation and fills gaps from Open-Meteo', async () => {
    const rec = await weatherNow({
      at,
      tz: 'America/New_York',
      station: 'KCHA',
      ...mockIo({
        'stations/KCHA/observations/latest': fixture('nws-kcha.json'),
        'metar?ids=KCHA': fixture('metar-kcha.json'),
        'api.open-meteo.com': fixture('open-meteo-current.json'),
      }),
    });
    expect(rec.basis).toBe('observed');
    expect(rec.citation.provider).toBe('nws');
    expect(rec.tempC).toBe(8.3);
    expect(rec.precipMmH).toBe(0);
    expect(rec.citations.map((c) => c.provider)).toEqual(expect.arrayContaining(['nws', 'open-meteo']));
    expect(rec.t).toBeLessThanOrEqual(NOW);
  });

  it('still reads METAR in Node when a station is set', async () => {
    const rec = await weatherNow({
      at,
      tz: 'America/New_York',
      station: 'KCHA',
      ...mockIo({
        'stations/KCHA/observations/latest': fixture('nws-kcha.json'),
        'metar?ids=KCHA': fixture('metar-kcha.json'),
        'api.open-meteo.com': fixture('open-meteo-current.json'),
      }),
    });
    expect(rec.citations.map((c) => c.provider)).toEqual(expect.arrayContaining(['awc']));
  });

  it('falls back to Open-Meteo when no station is given', async () => {
    const rec = await weatherNow({
      at,
      tz: 'America/New_York',
      ...mockIo({ 'api.open-meteo.com': fixture('open-meteo-current.json') }),
    });
    expect(rec.basis).toBe('estimated');
    expect(rec.citation.provider).toBe('open-meteo');
    expect(rec.wx).toBe('cloudy');
    expect(rec.text).toBe('Cloudy');
  });
});

describe('weatherForecast', () => {
  it('keeps future hours and daily rows', async () => {
    const rec = await weatherForecast({
      at,
      tz: 'America/New_York',
      ...mockIo({ 'api.open-meteo.com': fixture('open-meteo-forecast.json') }),
    });
    expect(rec.hourly.length).toBeGreaterThan(0);
    expect(rec.hourly.every((h) => h.t >= NOW - 3600e3)).toBe(true);
    expect(rec.daily[0]?.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(rec.citation.provider).toBe('open-meteo');
  });

  it('asks Open-Meteo for past days when the query wants history', async () => {
    let url = '';
    const rec = await weatherForecast({
      at,
      tz: 'America/New_York',
      pastDays: 10,
      forecastDays: 4,
      now: () => NOW,
      fetch: async (input) => {
        url = String(input);
        return new Response(JSON.stringify(fixture('open-meteo-forecast.json')), { headers: { 'content-type': 'application/json' } });
      },
    });
    expect(url).toContain('past_days=10');
    expect(url).toContain('forecast_days=4');
    expect(rec.daily.length).toBeGreaterThan(0);
  });
});

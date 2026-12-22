import { describe, expect, it } from 'vitest';
import { getJson, getText } from '../src/http.ts';
import { csv, inBounds, ts } from '../src/parse.ts';
import { jsonResponse, textResponse } from './mock.ts';

describe('http', () => {
  it('parses JSON and rejects HTTP errors', async () => {
    const io = { fetch: async () => jsonResponse({ ok: true }) };
    await expect(getJson('https://example.test/ok', io)).resolves.toEqual({ ok: true });
    const bad = { fetch: async () => jsonResponse({ error: true }, 503) };
    await expect(getJson('https://example.test/bad', bad)).rejects.toThrow(/HTTP 503/);
  });

  it('returns text bodies', async () => {
    const io = { fetch: async () => textResponse('latitude,longitude\n1,2\n') };
    await expect(getText('https://example.test/csv', io)).resolves.toMatch(/latitude/);
  });

  it('reads response bytes when Node Buffer is missing', async () => {
    const real = globalThis.Buffer;
    const bytes = new TextEncoder().encode(JSON.stringify({ tempC: 7.8 }));
    const body = {
      ok: true,
      status: 200,
      arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    } as Response;
    Reflect.deleteProperty(globalThis, 'Buffer');
    try {
      const io = { fetch: async () => body };
      await expect(getJson('https://example.test/now', io)).resolves.toEqual({ tempC: 7.8 });
    } finally {
      globalThis.Buffer = real;
    }
  });
});

describe('parse helpers', () => {
  it('reads unix seconds, ISO times, and CSV', () => {
    expect(ts(1797789600)).toBe(1797789600000);
    expect(ts('2026-12-20T18:00:00Z')).toBe(Date.parse('2026-12-20T18:00:00Z'));
    expect(csv('a,b\n1,2\n')).toEqual([{ a: '1', b: '2' }]);
    expect(csv('a;b\n1;2\n', ';')).toEqual([{ a: '1', b: '2' }]);
    expect(inBounds(35, -85.3, { south: 34.9, west: -85.5, north: 35.2, east: -85.1 })).toBe(true);
  });
});

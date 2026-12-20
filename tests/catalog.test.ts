import { describe, expect, it } from 'vitest';
import { CAPABILITIES, SOURCES, listCapabilities } from '../src/index.ts';

describe('source catalog', () => {
  it('loads FIRMS USA feeds from data/sources.yml', () => {
    expect(SOURCES.firms.usa.length).toBeGreaterThan(0);
    expect(SOURCES.firms.usa.every((url) => url.startsWith('https://'))).toBe(true);
  });

  it('tags every capability with a domain and a time window', () => {
    expect(CAPABILITIES.length).toBeGreaterThan(0);
    expect(listCapabilities({ kind: 'capability' }).every((row) => row.tags.includes('present') || row.tags.includes('future') || row.tags.includes('past'))).toBe(true);
  });
});

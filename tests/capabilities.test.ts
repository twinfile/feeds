import { describe, expect, it } from 'vitest';
import * as feeds from '../src/index.ts';
import { CAPABILITIES, TAGS, capabilityById, listCapabilities } from '../src/index.ts';

describe('capability taxonomy', () => {
  it('lists present weather capabilities from the tag vocabulary', () => {
    const rows = listCapabilities({ tags: ['weather', 'present'], kind: 'capability' });
    expect(rows.map((row) => row.id)).toEqual(['weather-now', 'weather-forecast', 'climate-normals', 'radar']);
    expect(capabilityById('weather-forecast')?.query).toContain('pastDays');
    expect(TAGS.time).toEqual(['past', 'present', 'future']);
  });

  it('exports every catalogued function', () => {
    for (const row of CAPABILITIES) {
      expect(typeof (feeds as Record<string, unknown>)[row.fn]).toBe('function');
    }
  });
});

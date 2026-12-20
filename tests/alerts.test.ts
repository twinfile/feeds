import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { alertsActive, parseNwsAlerts } from '../src/index.ts';
import { mockIo, NOW } from './mock.ts';

const here = dirname(fileURLToPath(import.meta.url));
const payload = JSON.parse(readFileSync(join(here, 'fixtures/nws-alerts.json'), 'utf8')) as unknown;

describe('alerts', () => {
  it('keeps actual live alerts and drops cancel and expired', () => {
    const alerts = parseNwsAlerts(payload, NOW);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({
      event: 'Tornado Warning',
      severity: 3,
      basis: 'observed',
      citation: { provider: 'nws' },
    });
    expect(alerts[0]?.lat).toBeCloseTo(35.04, 5);
    expect(alerts[0]?.polygon?.[0]).toEqual([35.0, -85.4]);
  });

  it('fetches by zone list', async () => {
    const alerts = await alertsActive({
      zones: ['TNC065'],
      ...mockIo({ 'alerts/active?zone=TNC065': payload }),
    });
    expect(alerts[0]?.id).toBe('nws:urn:oid:tornado');
  });
});

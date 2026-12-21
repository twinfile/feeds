import { SOURCES, withQuery } from '../catalog.js';
import { getJson } from '../http.js';
import type { FeedIo } from '../types/record.js';

export function glofasAlertsUrl(): string {
  return withQuery(SOURCES.glofas.wfs, {
    service: 'WFS',
    version: '2.0.0',
    request: 'GetFeature',
    typeName: 'sum_alerts',
    outputFormat: 'application/json',
  });
}

/** Raw GloFAS WFS flood-alert collection for ingest pipelines. */
export async function fetchGlofasAlerts(io: FeedIo = {}): Promise<unknown> {
  return getJson(glofasAlertsUrl(), { ...io, timeoutMs: io.timeoutMs ?? 40_000 });
}

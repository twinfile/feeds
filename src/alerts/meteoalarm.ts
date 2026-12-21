import { fill, SOURCES } from '../catalog.js';
import { FeedError } from '../error.js';
import { DEFAULT_UA, getJson, httpStatus, sleep } from '../http.js';
import type { FeedIo } from '../types/record.js';

const GEOMETRY_FETCH_ROUNDS = 2;
const GEOMETRY_RETRY_MS = 300;

/** Raw MeteoAlarm country warning feed for ingest pipelines. */
export async function fetchMeteoAlarmWarnings(country: string, io: FeedIo = {}): Promise<unknown> {
  const url = fill(SOURCES.meteoalarm.warnings, { country }, false);
  return getJson(url, io, { accept: 'application/json' });
}

function geometryUrls(kind: string, code: string): string[] {
  return SOURCES.meteoalarm.geometry.map((base) => `${base}/${kind}/${code}.geojson`);
}

async function fetchGeometryText(url: string, io: FeedIo): Promise<{ status: number; text?: string }> {
  const fetchFn = io.fetch ?? fetch;
  const timeoutMs = io.timeoutMs ?? 20_000;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetchFn(url, {
      signal: ctrl.signal,
      headers: {
        'user-agent': io.userAgent ?? DEFAULT_UA,
        accept: 'application/geo+json, application/json, text/plain',
        ...io.headers,
      },
    });
    if (res.status === 404) return { status: 404 };
    if (!res.ok) throw new FeedError(`HTTP ${res.status} for ${url}`, 'http');
    return { status: res.status, text: await res.text() };
  } catch (err) {
    if (err instanceof FeedError) throw err;
    throw new FeedError(`fetch failed for ${url}`, 'http', { cause: err });
  } finally {
    clearTimeout(timer);
  }
}

/** GeoJSON payload for a MeteoAlarm EMMA_ID or NUTS area, or null when every mirror is missing. */
export async function fetchMeteoAlarmAreaGeometry(kind: string, code: string, io: FeedIo = {}): Promise<string | null> {
  let lastStatus = 0;
  let sawMissing = false;
  for (let round = 0; round < GEOMETRY_FETCH_ROUNDS; round += 1) {
    for (const url of geometryUrls(kind, code)) {
      try {
        const page = await fetchGeometryText(url, io);
        if (page.status === 404) {
          sawMissing = true;
          continue;
        }
        if (page.text != null) return page.text;
      } catch (err) {
        lastStatus = httpStatus(err) ?? lastStatus;
      }
    }
    if (round + 1 < GEOMETRY_FETCH_ROUNDS && lastStatus && !sawMissing) {
      await sleep(GEOMETRY_RETRY_MS);
    }
  }
  if (sawMissing) return null;
  if (lastStatus) throw new FeedError(`HTTP ${lastStatus} for MeteoAlarm geometry ${kind}/${code}`, 'http');
  return null;
}

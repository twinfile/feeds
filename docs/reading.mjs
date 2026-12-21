export const CITIES = {
  chattanooga: {
    id: 'chattanooga',
    name: 'Chattanooga',
    country: 'US',
    at: { lat: 35.0456, lon: -85.3097 },
    tz: 'America/New_York',
    station: 'KCHA',
    bounds: { south: 34.96, west: -85.5, north: 35.18, east: -85.12 },
    zones: ['TNC065', 'TNZ099', 'TNZ098', 'GAC047', 'GAZ003'],
    marine: false,
    offices: ['MRX', 'FFC'],
    climate: 'CHAthr 9',
    river: 'CHAT1',
    airState: 'TN',
    airAreas: ['Chattanooga'],
    bikes: {
      infoUrl: 'https://chattanooga.publicbikesystem.net/customer/gbfs/v3.0/station_information',
      statusUrl: 'https://chattanooga.publicbikesystem.net/customer/gbfs/v3.0/station_status',
      ebikeTypeIds: ['EFIT', 'BOOST', 'ASTRO'],
    },
  },
  boston: {
    id: 'boston',
    name: 'Boston',
    country: 'US',
    at: { lat: 42.3554, lon: -71.0605 },
    tz: 'America/New_York',
    station: 'KBOS',
    bounds: { south: 42.15, west: -71.34, north: 42.58, east: -70.74 },
    zones: ['MAZ005', 'MAZ006', 'MAZ007', 'MAZ013', 'MAZ014', 'MAZ015', 'MAZ016', 'MAZ018', 'MAZ019', 'MAC009', 'MAC017', 'MAC021', 'MAC023', 'MAC025', 'ANZ230', 'ANZ231', 'ANZ251'],
    marine: true,
    offices: ['BOX'],
    climate: 'BOSthr 9',
    airState: 'MA',
    airAreas: ['Boston Metro'],
    bikes: {
      infoUrl: 'https://gbfs.lyft.com/gbfs/1.1/bos/en/station_information.json',
      statusUrl: 'https://gbfs.lyft.com/gbfs/1.1/bos/en/station_status.json',
    },
    tide: 8443970,
    tideName: 'Boston',
    waterTemp: 8454000,
    waterTempName: 'Providence',
    current: 'bh0101',
    wind: 8444069,
    windName: 'Castle Island',
  },
  inglewood: {
    id: 'inglewood',
    name: 'Inglewood',
    country: 'US',
    at: { lat: 33.9535, lon: -118.3392 },
    tz: 'America/Los_Angeles',
    station: 'KLAX',
    bounds: { south: 33.89, west: -118.51, north: 34.02, east: -118.28 },
    zones: ['CAZ368', 'CAZ366', 'CAC037'],
    marine: true,
    offices: ['LOX'],
    climate: 'LAXthr 9',
    airState: 'CA',
    airAreas: ['SW Coastal LA', 'South Coastal LA', 'S Central LA CO'],
    bikes: {
      infoUrl: 'https://gbfs.bcycle.com/1/bcycle_lametro/station_information.json',
      statusUrl: 'https://gbfs.bcycle.com/1/bcycle_lametro/station_status.json',
    },
    tide: 9410840,
    tideName: 'Santa Monica',
    waterTemp: 9410840,
    waterTempName: 'Santa Monica',
    wind: 9410840,
    windName: 'Santa Monica',
  },
  tokyo: {
    id: 'tokyo',
    name: 'Tokyo',
    country: 'JP',
    at: { lat: 35.6812, lon: 139.7671 },
    tz: 'Asia/Tokyo',
    bounds: { south: 35.53, west: 139.56, north: 35.82, east: 139.91 },
    bikes: {
      infoUrl: 'https://api-public.odpt.org/api/v4/gbfs/docomo-cycle-tokyo/station_information.json',
      statusUrl: 'https://api-public.odpt.org/api/v4/gbfs/docomo-cycle-tokyo/station_status.json',
    },
  },
  dubai: {
    id: 'dubai',
    name: 'Dubai',
    country: 'AE',
    at: { lat: 25.2048, lon: 55.2708 },
    tz: 'Asia/Dubai',
    bounds: { south: 25.04, west: 55.08, north: 25.36, east: 55.48 },
    bikes: {
      infoUrl: 'https://dubai.publicbikesystem.net/customer/gbfs/v3.0/station_information',
      statusUrl: 'https://dubai.publicbikesystem.net/customer/gbfs/v3.0/station_status',
    },
  },
  montreal: {
    id: 'montreal',
    name: 'Montreal',
    country: 'CA',
    at: { lat: 45.5017, lon: -73.5673 },
    tz: 'America/Toronto',
    bounds: { south: 45.40, west: -73.78, north: 45.70, east: -73.47 },
    bikes: {
      infoUrl: 'https://gbfs.velobixi.com/gbfs/en/station_information.json',
      statusUrl: 'https://gbfs.velobixi.com/gbfs/en/station_status.json',
    },
  },
};

export const CITY_IDS = ['chattanooga', 'boston', 'inglewood', 'tokyo', 'dubai', 'montreal'];

export const PLACE = { ...CITIES.chattanooga };

export function setCity(id) {
  const next = CITIES[id] ?? CITIES.chattanooga;
  for (const key of Object.keys(PLACE)) delete PLACE[key];
  Object.assign(PLACE, next);
  return PLACE;
}

export function ymd(t = Date.now()) {
  return new Date(t).toISOString().slice(0, 10);
}

export function citeOf(rec) {
  if (Array.isArray(rec)) return rec[0]?.citation?.attribution ?? '';
  return rec?.citation?.attribution ?? '';
}

export function nums(values) {
  return (values ?? []).filter((v) => typeof v === 'number' && Number.isFinite(v));
}

/** Keep first and last points while thinning a long series to `limit` bars. */
export function sampleSeries(values, limit = 24) {
  const series = nums(values);
  if (series.length <= limit) return series;
  const out = [];
  for (let i = 0; i < limit; i++) {
    out.push(series[Math.round((i * (series.length - 1)) / (limit - 1))]);
  }
  return out;
}

export function pastHours(rows, pick, now = Date.now(), hours = 24) {
  return nums((rows ?? [])
    .filter((row) => typeof row?.t === 'number' && row.t <= now + 1800e3 && now - row.t <= hours * 3600e3)
    .map(pick));
}

export function nearestIndex(times, now = Date.now()) {
  let best = 0;
  let dist = Infinity;
  for (let i = 0; i < times.length; i++) {
    const d = Math.abs(times[i] - now);
    if (d < dist) {
      best = i;
      dist = d;
    }
  }
  return best;
}

/** Shape a station reading plus hourly temps into the livetile payload. */
export function tileFrom(now, forecast) {
  const series = [];
  for (const hour of forecast.hourly ?? []) {
    if (typeof hour.tempC === 'number' && Number.isFinite(hour.tempC)) series.push(hour.tempC);
  }
  const value = typeof now.tempC === 'number' && Number.isFinite(now.tempC) ? now.tempC : series[0];
  if (typeof value === 'number' && series.length) series[0] = value;
  else if (typeof value === 'number') series.push(value);
  return {
    id: now.id,
    station: PLACE.station ?? PLACE.name,
    label: now.text ?? 'Station',
    wx: now.wx ?? 'cloudy',
    value,
    unit: '°C',
    series,
    t: now.t,
    basis: now.basis,
    citation: now.citation?.attribution ?? '',
  };
}

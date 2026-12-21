export const CITIES = {
  chattanooga: {
    id: 'chattanooga',
    name: 'Chattanooga',
    country: 'US',
    at: { lat: 35.0456, lon: -85.3097 },
    tz: 'America/New_York',
    station: 'KCHA',
    stationAt: { lat: 35.03333, lon: -85.2 },
    bounds: { south: 34.96, west: -85.5, north: 35.18, east: -85.12 },
    zones: ['TNC065', 'TNZ099', 'TNZ098', 'GAC047', 'GAZ003'],
    marine: false,
    offices: ['MRX', 'FFC'],
    climate: 'CHAthr 9',
    river: 'CHAT1',
    riverAt: { lat: 35.056111, lon: -85.306389 },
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
    stationAt: { lat: 42.36056, lon: -71.01056 },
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
    tideAt: { lat: 42.35389, lon: -71.05028 },
    waterTemp: 8454000,
    waterTempName: 'Providence',
    waterTempAt: { lat: 41.807167, lon: -71.400665 },
    current: 'bh0101',
    currentName: 'Castle Island',
    currentAt: { lat: 42.34086227416992, lon: -71.01233673095703 },
    wind: 8444069,
    windName: 'Castle Island',
    windAt: { lat: 42.340862, lon: -71.01234 },
  },
  inglewood: {
    id: 'inglewood',
    name: 'Inglewood',
    country: 'US',
    at: { lat: 33.9535, lon: -118.3392 },
    tz: 'America/Los_Angeles',
    station: 'KLAX',
    stationAt: { lat: 33.93806, lon: -118.38889 },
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
    tideAt: { lat: 34.0083, lon: -118.5 },
    waterTemp: 9410840,
    waterTempName: 'Santa Monica',
    waterTempAt: { lat: 34.0083, lon: -118.5 },
    wind: 9410840,
    windName: 'Santa Monica',
    windAt: { lat: 34.0083, lon: -118.5 },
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

export function pairsOf(rows, pick) {
  return (rows ?? []).flatMap((row) => {
    const v = pick(row);
    return typeof v === 'number' && Number.isFinite(v) && typeof row?.t === 'number'
      ? [{ v, t: row.t }]
      : [];
  });
}

export function samplePairs(pairs, limit = 24) {
  const rows = (pairs ?? []).filter((row) => typeof row?.v === 'number' && Number.isFinite(row.v) && typeof row?.t === 'number');
  if (rows.length <= limit) return rows;
  const out = [];
  for (let i = 0; i < limit; i++) {
    out.push(rows[Math.round((i * (rows.length - 1)) / (limit - 1))]);
  }
  return out;
}

export function pastHours(rows, pick, now = Date.now(), hours = 24) {
  return pastHourPairs(rows, pick, now, hours).map((row) => row.v);
}

export function pastHourPairs(rows, pick, now = Date.now(), hours = 24) {
  return pairsOf(
    (rows ?? []).filter((row) => typeof row?.t === 'number' && row.t <= now + 1800e3 && now - row.t <= hours * 3600e3),
    pick,
  );
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function zonePart(t, tz, type, opts = {}) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, ...opts }).formatToParts(new Date(t));
  return parts.find((row) => row.type === type)?.value ?? '';
}

function dayKey(t, tz) {
  const opts = { year: 'numeric', month: '2-digit', day: '2-digit' };
  return `${zonePart(t, tz, 'year', opts)}-${zonePart(t, tz, 'month', opts)}-${zonePart(t, tz, 'day', opts)}`;
}

function dayName(t, tz) {
  return zonePart(t, tz, 'weekday', { weekday: 'short' });
}

function localHour(t, tz) {
  const hour = Number(zonePart(t, tz, 'hour', { hour: 'numeric', hour12: false }));
  return hour === 24 ? 0 : hour;
}

function shortHour(t, tz) {
  const hour = zonePart(t, tz, 'hour', { hour: 'numeric', hour12: true });
  const dayPeriod = zonePart(t, tz, 'dayPeriod', { hour: 'numeric', hour12: true }).toLowerCase();
  return `${hour}${dayPeriod.startsWith('p') ? 'p' : 'a'}`;
}

function dateFromYmd(date) {
  const [year, month, day] = String(date).split('-').map(Number);
  return Date.UTC(year, (month || 1) - 1, day || 1, 12);
}

export function clockTips(times, tz = 'UTC') {
  const minutes = (times ?? []).some((t, i, all) => i > 0 && Math.abs(t - all[i - 1]) < 50 * 60e3);
  return (times ?? []).map((t) => {
    const opts = {
      timeZone: tz,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      hour12: true,
    };
    if (minutes) opts.minute = '2-digit';
    return new Intl.DateTimeFormat('en-US', opts).format(t).replace(', ', ' · ');
  });
}

export function clockAxis(times, tz = 'UTC', nowIndex) {
  const labels = (times ?? []).map(() => '');
  if (!labels.length) return labels;
  const span = times.at(-1) - times[0];
  const hourly = span >= 8 * 3600e3;
  let lastDay = '';
  times.forEach((t, i) => {
    const day = dayKey(t, tz);
    const hour = localHour(t, tz);
    if (i === 0 || day !== lastDay) labels[i] = dayName(t, tz);
    else if (hourly && hour % 6 === 0) labels[i] = shortHour(t, tz);
    else if (!hourly && i > 0 && i % 4 === 0) labels[i] = shortHour(t, tz);
    lastDay = day;
  });
  if (nowIndex === 0) labels[0] = 'now';
  else if (nowIndex === times.length - 1) labels[times.length - 1] = 'now';
  return labels;
}

export function dateTips(dates) {
  return (dates ?? []).map((date) => new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(dateFromYmd(date)));
}

export function dateAxis(dates, nowIndex) {
  const labels = (dates ?? []).map(() => '');
  if (!labels.length) return labels;
  let lastMonth = '';
  dates.forEach((date, i) => {
    const month = date.slice(5, 7);
    if (dates.length <= 10) labels[i] = dayName(dateFromYmd(date), 'UTC');
    else if (i === 0 || month !== lastMonth) labels[i] = MONTHS[Number(month) - 1] ?? '';
    else if (i % 2 === 0) labels[i] = String(Number(date.slice(8, 10)));
    lastMonth = month;
  });
  if (nowIndex === 0) labels[0] = 'now';
  else if (nowIndex === dates.length - 1) labels[dates.length - 1] = 'now';
  return labels;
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
  const hours = (forecast.hourly ?? []).filter((hour) => typeof hour.tempC === 'number' && Number.isFinite(hour.tempC));
  const series = hours.map((hour) => hour.tempC);
  const times = hours.map((hour) => hour.t);
  const value = typeof now.tempC === 'number' && Number.isFinite(now.tempC) ? now.tempC : series[0];
  if (typeof value === 'number' && series.length) series[0] = value;
  else if (typeof value === 'number') {
    series.push(value);
    times.push(now.t);
  }
  return {
    id: now.id,
    station: PLACE.station ?? PLACE.name,
    label: now.text ?? 'Station',
    wx: now.wx ?? 'cloudy',
    value,
    unit: '°C',
    series,
    times,
    t: now.t,
    basis: now.basis,
    citation: now.citation?.attribution ?? '',
  };
}

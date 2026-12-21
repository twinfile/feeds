import { weatherNow } from '../dist/weather/now.js';
import { weatherForecast } from '../dist/weather/forecast.js';
import { climateHistory, climateNormals } from '../dist/weather/acis.js';
import { radarComposite } from '../dist/weather/radar.js';
import { alertsActive } from '../dist/alerts/nws.js';
import { stormReports } from '../dist/alerts/lsr.js';
import { earthquakes } from '../dist/hazards/usgs.js';
import { fires } from '../dist/hazards/firms.js';
import { spaceWeather } from '../dist/hazards/swpc.js';
import { airQuality } from '../dist/air/open-meteo.js';
import { airNowAreas, airNowMonitors } from '../dist/air/airnow.js';
import { radiation } from '../dist/air/safecast.js';
import { holidays } from '../dist/calendar/nager.js';
import { gbfsStations } from '../dist/transit/gbfs.js';
import { harborCurrent, harborWind, tide, tideDatums, tideFloodLevels, tidePredictions, waterTemperature } from '../dist/water/coops.js';
import { riverGauge, riverGauges } from '../dist/water/nwps.js';
import { waterGauges } from '../dist/water/usgs.js';
import { alertsOfKind } from './alerts.mjs';
import { CITY_IDS, citeOf, nearestIndex, nums, pastHours, PLACE, sampleSeries, setCity, tileFrom, ymd } from './reading.mjs';

function tile(partial) {
  return {
    value: '—',
    unit: '',
    label: '',
    citation: '',
    series: [],
    ...partial,
  };
}

function unavailable(label) {
  return tile({ label, citation: PLACE.name });
}

const CORS_BLOCKED = /(?:safecast\.org|firms\.modaps\.eosdis\.nasa\.gov|aviationweather\.gov)/;

/** Keep the browser from requesting hosts that omit usable CORS headers. */
function pageIo() {
  if (typeof document === 'undefined') return {};
  return {
    fetch: (input, init) => {
      const url = String(input);
      if (CORS_BLOCKED.test(url)) return Promise.reject(new TypeError(`CORS blocked ${url}`));
      return fetch(input, init);
    },
  };
}

function dayOffset(days) {
  return ymd(Date.now() + days * 864e5);
}

let forecastMemo = { city: '', promise: null };
let airMemo = { city: '', promise: null };

function cityForecast() {
  if (forecastMemo.city !== PLACE.id) {
    forecastMemo = { city: PLACE.id, promise: weatherForecast({ at: PLACE.at, tz: PLACE.tz, hours: 24 }) };
  }
  return forecastMemo.promise;
}

function cityAir() {
  if (airMemo.city !== PLACE.id) {
    airMemo = { city: PLACE.id, promise: airQuality({ at: PLACE.at, tz: PLACE.tz }) };
  }
  return airMemo.promise;
}

async function loadWeatherNow() {
  const query = { at: PLACE.at, tz: PLACE.tz, ...pageIo() };
  const nowQuery = PLACE.station ? { ...query, station: PLACE.station } : query;
  const [now, forecast] = await Promise.all([
    weatherNow(nowQuery),
    cityForecast(),
  ]);
  const data = tileFrom(now, forecast);
  return tile({
    value: data.value,
    unit: data.unit,
    label: `${data.station} · ${data.label}`,
    citation: data.citation,
    series: data.series,
    nowIndex: 0,
    wx: data.wx,
    t: data.t,
    digits: 1,
  });
}

async function loadWeatherForecast() {
  const rec = await cityForecast();
  const series = nums(rec.hourly.map((hour) => hour.tempC));
  return tile({
    value: series[0],
    unit: '°C',
    label: `${series.length}h window`,
    citation: citeOf(rec),
    series,
    nowIndex: 0,
    wx: rec.hourly[0]?.wx,
    t: rec.t,
    digits: 1,
  });
}

async function loadForecastWind() {
  const rec = await cityForecast();
  const series = nums(rec.hourly.map((hour) => hour.windMps));
  return tile({
    value: series[0],
    unit: 'm/s',
    label: rec.hourly[0]?.windDir == null ? `${series.length}h wind` : `From ${Math.round(rec.hourly[0].windDir)}°`,
    citation: citeOf(rec),
    series,
    nowIndex: 0,
    t: rec.t,
    digits: 1,
  });
}

async function loadForecastRain() {
  const rec = await cityForecast();
  const series = nums(rec.hourly.map((hour) => hour.precipMmH));
  const peak = series.length ? Math.max(...series) : 0;
  return tile({
    value: series[0] ?? 0,
    unit: 'mm/h',
    label: `Peak ${peak.toFixed(1)} mm/h`,
    citation: citeOf(rec),
    series,
    nowIndex: 0,
    t: rec.t,
    digits: 1,
  });
}

async function loadForecastHigh() {
  const rec = await cityForecast();
  const today = rec.daily[0];
  return tile({
    value: today?.maxC,
    unit: '°C high',
    label: today?.date ?? PLACE.name,
    citation: citeOf(rec),
    series: nums(rec.daily.map((day) => day.maxC)),
    nowIndex: 0,
    t: rec.t,
    digits: 1,
  });
}

async function loadForecastLow() {
  const rec = await cityForecast();
  const today = rec.daily[0];
  return tile({
    value: today?.minC,
    unit: '°C low',
    label: today?.date ?? PLACE.name,
    citation: citeOf(rec),
    series: nums(rec.daily.map((day) => day.minC)),
    nowIndex: 0,
    t: rec.t,
    digits: 1,
  });
}

let alertMemo = { city: '', promise: null };

function cityAlerts() {
  if (!PLACE.zones?.length) return Promise.resolve([]);
  if (alertMemo.city !== PLACE.id) {
    alertMemo = { city: PLACE.id, promise: alertsActive({ zones: PLACE.zones }) };
  }
  return alertMemo.promise;
}

export function resetCityAlerts() {
  alertMemo = { city: '', promise: null };
  forecastMemo = { city: '', promise: null };
  airMemo = { city: '', promise: null };
}

function alertTile(rows, empty) {
  const top = [...rows].sort((a, b) => b.severity - a.severity)[0];
  return tile({
    value: rows.length,
    unit: rows.length === 1 ? 'alert' : 'alerts',
    label: top?.event ?? empty,
    citation: citeOf(top) || 'NOAA National Weather Service',
    series: rows.map((row) => row.severity + 1).slice(0, 18),
    nowIndex: -1,
    meter: rows.length ? Math.min(100, rows.length * 25) : 8,
    t: top?.t,
    digits: 0,
  });
}

async function loadAlerts() {
  return alertTile(await cityAlerts(), 'No active alerts');
}

async function loadAlertKind(kind, empty) {
  return alertTile(alertsOfKind(await cityAlerts(), kind), empty);
}

async function loadAlertFlood() {
  return loadAlertKind('flood', 'No flood alerts');
}

async function loadAlertSevere() {
  return loadAlertKind('severe', 'No severe storm alerts');
}

async function loadAlertWinter() {
  return loadAlertKind('winter', 'No winter alerts');
}

async function loadAlertWind() {
  return loadAlertKind('wind', 'No wind alerts');
}

async function loadAlertFire() {
  return loadAlertKind('fire', 'No fire weather alerts');
}

async function loadAlertMarine() {
  if (!PLACE.marine) return unavailable(`No marine alerts for ${PLACE.name}`);
  return loadAlertKind('marine', 'No marine alerts');
}

async function loadAlertOther() {
  return loadAlertKind('other', 'No other alerts');
}

/** Twelve live cards for each demo city. */
export const CITY_TILES = {
  chattanooga: [
    'weather-now', 'weather-forecast', 'radar', 'climate-history',
    'air-quality', 'alerts-flood', 'alerts-severe', 'storm-reports',
    'river-gauge', 'earthquakes', 'holidays', 'bike-stations',
  ],
  boston: [
    'weather-now', 'weather-forecast', 'radar', 'climate-normals',
    'airnow-monitors', 'alerts-marine', 'alerts-winter', 'alerts-wind',
    'tide', 'harbor-current', 'harbor-wind', 'bike-stations',
  ],
  inglewood: [
    'weather-now', 'radar', 'airnow-areas', 'alerts-wind',
    'alerts-marine', 'alerts-fire', 'tide', 'tide-predictions',
    'water-temperature', 'harbor-wind', 'earthquakes', 'bike-stations',
  ],
  tokyo: [
    'weather-now', 'weather-forecast', 'forecast-wind', 'forecast-rain',
    'air-quality', 'air-uv', 'earthquakes', 'space-weather',
    'holidays', 'bike-stations', 'forecast-high', 'air-pm25',
  ],
  dubai: [
    'weather-now', 'weather-forecast', 'forecast-high', 'forecast-low',
    'forecast-wind', 'forecast-rain', 'air-quality', 'air-uv',
    'air-pm25', 'space-weather', 'earthquakes', 'bike-stations',
  ],
  montreal: [
    'weather-now', 'forecast-low', 'forecast-rain', 'forecast-wind',
    'air-quality', 'air-pm25', 'holidays', 'bike-stations',
    'space-weather', 'weather-forecast', 'air-uv', 'earthquakes',
  ],
};

export function tileVisible(spec, place = PLACE) {
  const city = place && typeof place === 'object' && place.id ? place : PLACE;
  return (CITY_TILES[city.id] ?? CITY_TILES.chattanooga).includes(spec.id);
}

/** Pick a random city card, skipping the one already on the sheet. */
export function nextRandomTile(ids, currentId, random = Math.random) {
  const pool = ids.filter((id) => id !== currentId);
  const list = pool.length ? pool : ids;
  if (!list.length) return '';
  return list[Math.floor(random() * list.length)];
}

async function loadQuakes() {
  const rows = await earthquakes({ at: PLACE.at, days: 14, radiusKm: 400, includeSignificant: false });
  const series = nums(rows.map((row) => row.mag)).slice(0, 18).reverse();
  const top = rows[0];
  return tile({
    value: rows.length ? top.mag : 0,
    unit: rows.length ? 'M' : 'quakes',
    label: rows.length ? `${rows.length} nearby · ${top.place}` : 'None in 400 km / 14 d',
    citation: citeOf(top) || 'U.S. Geological Survey',
    series,
    nowIndex: series.length ? series.length - 1 : undefined,
    t: top?.t,
    digits: 1,
  });
}

async function loadFires() {
  const rows = await fires({ region: 'usa', bounds: PLACE.bounds, limit: 80, timeoutMs: 40_000, ...pageIo() });
  const series = nums(rows.map((row) => row.frpMw)).slice(0, 18);
  return tile({
    value: rows.length,
    unit: rows.length === 1 ? 'fire' : 'fires',
    label: rows.length ? `${PLACE.name} · ${rows[0].satellite ?? 'VIIRS'} · ${rows[0].frpMw ?? '—'} MW` : `No detections in ${PLACE.name}`,
    citation: 'NASA FIRMS',
    series,
    t: rows[0]?.t,
    digits: 0,
  });
}

async function loadSpace() {
  const rec = await spaceWeather({ at: PLACE.at });
  return tile({
    value: rec.kp,
    unit: 'Kp',
    label: rec.xrayClass ? `X-ray ${rec.xrayClass}` : `Wind ${rec.solarWindKmS ?? '—'} km/s`,
    citation: citeOf(rec),
    series: sampleSeries(rec.kpSeries ?? nums([rec.kp]), 18),
    nowIndex: rec.kpSeries?.length ? sampleSeries(rec.kpSeries, 18).length - 1 : 0,
    meter: typeof rec.kp === 'number' ? (rec.kp / 9) * 100 : undefined,
    t: rec.t,
    digits: 1,
  });
}

async function loadHolidays() {
  const country = PLACE.country;
  if (!country) return unavailable(`No holiday feed for ${PLACE.name}`);
  const year = new Date().getUTCFullYear();
  const today = ymd();
  let rows = await holidays({ country, year });
  let next = rows.find((row) => row.date >= today);
  if (!next) {
    rows = await holidays({ country, year: year + 1 });
    next = rows[0];
  }
  return tile({
    value: next?.localName || next?.name || '—',
    unit: '',
    label: next?.date ?? `${country} ${year}`,
    citation: citeOf(next) || 'Nager.Date',
    t: next?.t,
  });
}

function airSeries(rec, pick) {
  const series = pastHours(rec.hourly, pick);
  return { series, nowIndex: series.length ? series.length - 1 : undefined };
}

async function loadAir() {
  const rec = await cityAir();
  const graph = airSeries(rec, (row) => row.aqi);
  return tile({
    value: rec.aqi,
    unit: 'AQI',
    label: `PM2.5 ${rec.pm25 ?? '—'} · UV ${rec.uv ?? '—'}`,
    citation: citeOf(rec),
    series: graph.series,
    nowIndex: graph.nowIndex,
    meter: typeof rec.aqi === 'number' ? rec.aqi : undefined,
    t: rec.t,
    digits: 0,
  });
}

async function loadAirUv() {
  const rec = await cityAir();
  const graph = airSeries(rec, (row) => row.uv);
  return tile({
    value: rec.uv,
    unit: 'UV',
    label: rec.uvMaxToday == null ? PLACE.name : `Max today ${rec.uvMaxToday}`,
    citation: citeOf(rec),
    series: graph.series,
    nowIndex: graph.nowIndex,
    meter: typeof rec.uv === 'number' ? (rec.uv / 11) * 100 : undefined,
    t: rec.t,
    digits: 1,
  });
}

async function loadAirPm25() {
  const rec = await cityAir();
  const graph = airSeries(rec, (row) => row.pm25);
  return tile({
    value: rec.pm25,
    unit: 'µg/m³',
    label: rec.pm10 == null ? `AQI ${rec.aqi ?? '—'}` : `PM10 ${rec.pm10}`,
    citation: citeOf(rec),
    series: graph.series,
    nowIndex: graph.nowIndex,
    t: rec.t,
    digits: 1,
  });
}

async function loadRadiation() {
  const rows = await radiation({ at: PLACE.at, distanceM: 80_000, timeoutMs: 40_000, ...pageIo() });
  const ordered = [...rows].sort((a, b) => a.t - b.t);
  const top = ordered.at(-1);
  const series = sampleSeries(ordered.map((row) => row.value), 18);
  return tile({
    value: top?.value ?? 0,
    unit: top?.unit ?? 'cpm',
    label: rows.length ? `${rows.length} readings` : 'No recent Safecast hits',
    citation: citeOf(top) || 'Safecast',
    series,
    nowIndex: series.length ? series.length - 1 : undefined,
    t: top?.t,
    digits: 1,
  });
}

async function loadTide() {
  if (PLACE.tide == null) return unavailable(`No tide gauge in ${PLACE.name}`);
  const rec = await tide({ station: PLACE.tide });
  return tile({
    value: rec.levelMsl,
    unit: 'm MSL',
    label: `${PLACE.tideName ?? PLACE.name} ${PLACE.tide} · ${rec.trend}`,
    citation: citeOf(rec),
    series: sampleSeries(rec.samples.map((row) => row.levelM), 24),
    nowIndex: sampleSeries(rec.samples.map((row) => row.levelM), 24).length - 1,
    t: rec.t,
    digits: 2,
  });
}

async function loadTidePredictions() {
  if (PLACE.tide == null) return unavailable(`No tide gauge in ${PLACE.name}`);
  const rec = await tidePredictions({ station: PLACE.tide, hours: 24, intervalMin: 30 });
  const next = rec.highLow.find((row) => row.t >= Date.now()) ?? rec.highLow[0];
  return tile({
    value: next?.levelM,
    unit: next ? `m ${next.type === 'H' ? 'high' : 'low'}` : 'm',
    label: next ? new Date(next.t).toISOString().slice(11, 16) + 'Z' : `${PLACE.tideName ?? PLACE.name} tide`,
    citation: citeOf(rec),
    series: sampleSeries(rec.samples.map((row) => row.levelM), 24),
    nowIndex: nearestIndex(
      rec.samples.length <= 24
        ? rec.samples.map((row) => row.t)
        : Array.from({ length: 24 }, (_, i) => rec.samples[Math.round((i * (rec.samples.length - 1)) / 23)].t),
    ),
    t: rec.t,
    digits: 2,
  });
}

async function loadTideDatums() {
  if (PLACE.tide == null) return unavailable(`No tide gauge in ${PLACE.name}`);
  const rec = await tideDatums({ station: PLACE.tide });
  return tile({
    value: rec.mhhwM,
    unit: 'm MHHW',
    label: `MSL ${rec.mslM.toFixed(2)} · MLLW ${rec.mllwM.toFixed(2)}`,
    citation: 'NOAA Tides and Currents',
    digits: 2,
  });
}

async function loadTideFlood() {
  if (PLACE.tide == null) return unavailable(`No tide gauge in ${PLACE.name}`);
  const rec = await tideFloodLevels({ station: PLACE.tide });
  return tile({
    value: rec.minorM,
    unit: 'm minor',
    label: `Mod ${rec.moderateM ?? '—'} · Maj ${rec.majorM ?? '—'}`,
    citation: 'NOAA Tides and Currents',
    digits: 2,
  });
}

async function loadWaterTemp() {
  if (PLACE.waterTemp == null) return unavailable(`No coastal water temp in ${PLACE.name}`);
  const rec = await waterTemperature({ station: PLACE.waterTemp });
  return tile({
    value: rec.valueC,
    unit: '°C',
    label: `${PLACE.waterTempName ?? PLACE.name} ${PLACE.waterTemp}`,
    citation: citeOf(rec),
    series: sampleSeries((rec.samples ?? []).map((row) => row.valueC), 24),
    nowIndex: sampleSeries((rec.samples ?? []).map((row) => row.valueC), 24).length - 1,
    t: rec.t,
    digits: 1,
  });
}

async function loadHarborCurrent() {
  if (PLACE.current == null) return unavailable(`No harbor current meter in ${PLACE.name}`);
  const rec = await harborCurrent({ station: PLACE.current });
  return tile({
    value: rec.speedMps,
    unit: 'm/s',
    label: `Toward ${Math.round(rec.towardDeg)}°`,
    citation: citeOf(rec),
    series: sampleSeries((rec.samples ?? []).map((row) => row.speedMps), 24),
    nowIndex: sampleSeries((rec.samples ?? []).map((row) => row.speedMps), 24).length - 1,
    t: rec.t,
    digits: 2,
  });
}

async function loadHarborWind() {
  if (PLACE.wind == null) return unavailable(`No harbor wind station in ${PLACE.name}`);
  const rec = await harborWind({ station: PLACE.wind });
  return tile({
    value: rec.speedMps,
    unit: 'm/s',
    label: rec.fromDeg == null ? (PLACE.windName ?? PLACE.name) : `From ${Math.round(rec.fromDeg)}°`,
    citation: citeOf(rec),
    series: sampleSeries((rec.samples ?? []).map((row) => row.speedMps), 24),
    nowIndex: sampleSeries((rec.samples ?? []).map((row) => row.speedMps), 24).length - 1,
    t: rec.t,
    digits: 1,
  });
}

async function loadClimateHistory() {
  const rows = await climateHistory({
    station: PLACE.station,
    startDate: dayOffset(-10),
    endDate: dayOffset(-1),
  });
  const series = nums(rows.map((row) => row.maxC));
  const last = rows.at(-1);
  return tile({
    value: last?.maxC,
    unit: '°C high',
    label: last ? `${last.date} · low ${last.minC ?? '—'}°C` : `${PLACE.station} climate`,
    citation: 'NOAA Regional Climate Centers ACIS',
    series,
    nowIndex: series.length ? series.length - 1 : undefined,
    digits: 1,
  });
}

async function loadClimateNormals() {
  const rec = await climateNormals({
    station: PLACE.climate,
    date: ymd(),
    recordsFromYear: 1890,
    timeoutMs: 40_000,
  });
  return tile({
    value: rec.highC,
    unit: '°C normal',
    label: `Low ${rec.lowC ?? '—'} · rec ${rec.recordHighC ?? '—'} (${rec.recordHighYear ?? '—'})`,
    citation: citeOf(rec),
    t: rec.t,
    digits: 1,
  });
}

async function loadRadar() {
  const rec = await radarComposite({ bounds: PLACE.bounds, width: 420, height: 280, frames: 4, timeoutMs: 30_000 });
  const ageMin = Math.max(0, Math.round((Date.now() - rec.t) / 60e3));
  return tile({
    value: ageMin,
    unit: 'min ago',
    label: 'NEXRAD composite',
    citation: citeOf(rec),
    image: rec.url,
    bounds: rec.bounds,
    t: rec.t,
    digits: 0,
  });
}

async function loadAirNowAreas() {
  const rows = await airNowAreas({
    state: PLACE.airState,
    areas: PLACE.airAreas,
    tz: PLACE.tz,
    timeoutMs: 40_000,
  });
  const top = [...rows].sort((a, b) => b.aqi - a.aqi)[0];
  return tile({
    value: top?.aqi ?? 0,
    unit: 'AQI',
    label: top ? `${top.name} · ${top.pollutant} · ${top.category}` : `No ${PLACE.name} area row`,
    citation: 'EPA AirNow',
    series: nums(rows.map((row) => row.aqi)),
    nowIndex: Math.max(0, rows.findIndex((row) => row.aqi === top?.aqi)),
    meter: typeof top?.aqi === 'number' ? top.aqi : undefined,
    t: top?.t,
    digits: 0,
  });
}

async function loadAirNowMonitors() {
  const rows = await airNowMonitors({ bounds: PLACE.bounds, timeoutMs: 60_000 });
  const pm = rows.flatMap((row) => row.readings.filter((reading) => reading.param === 'PM2.5').map((reading) => reading.value));
  const top = rows[0];
  return tile({
    value: pm[0] ?? rows.length,
    unit: pm[0] != null ? 'µg/m³' : 'sites',
    label: top ? `${rows.length} sites · ${top.name}` : 'No monitors in bounds',
    citation: citeOf(top) || 'EPA AirNow',
    series: nums(pm).slice(0, 18),
    nowIndex: 0,
    t: top?.t,
    digits: 1,
  });
}

async function loadStormReports() {
  const rows = await stormReports({ offices: PLACE.offices, bounds: PLACE.bounds, hours: 24, timeoutMs: 40_000 });
  const now = Date.now();
  const buckets = Array.from({ length: 24 }, () => 0);
  for (const row of rows) {
    const ageH = Math.floor((now - row.t) / 3600e3);
    if (ageH >= 0 && ageH < 24) buckets[23 - ageH] += 1;
  }
  return tile({
    value: rows.length,
    unit: rows.length === 1 ? 'report' : 'reports',
    label: rows[0] ? `${rows[0].kind}${rows[0].city ? ` · ${rows[0].city}` : ''}` : 'No LSR in 24 h',
    citation: citeOf(rows) || 'Iowa Environmental Mesonet',
    series: rows.length ? buckets : [],
    nowIndex: 23,
    meter: rows.length ? Math.min(100, rows.length * 20) : 8,
    t: rows[0]?.t,
    digits: 0,
  });
}

async function loadRiverGauge() {
  if (PLACE.river) {
    const rec = await riverGauge({ station: PLACE.river });
    const series = sampleSeries((rec.samples ?? []).map((row) => row.stageFt), 24);
    const flood = rec.floodStageFt ?? rec.actionStageFt;
    return tile({
      value: rec.stageFt,
      unit: 'ft',
      label: `${rec.name ?? PLACE.river} · ${rec.category}`,
      citation: citeOf(rec),
      series: series.length ? series : [rec.stageFt],
      nowIndex: series.length ? series.length - 1 : 0,
      meter: flood ? (rec.stageFt / flood) * 100 : undefined,
      t: rec.t,
      digits: 1,
    });
  }
  const rows = await riverGauges({ bounds: PLACE.bounds, timeoutMs: 40_000 });
  const top = rows[0];
  if (!top) return unavailable(`No NWPS gauge in ${PLACE.name}`);
  return tile({
    value: top.stageM,
    unit: 'm',
    label: `${top.name} · ${top.category}`,
    citation: citeOf(top),
    series: nums(rows.map((row) => row.stageM)).slice(0, 18),
    nowIndex: 0,
    t: top.t,
    digits: 2,
  });
}

async function loadRiverGauges() {
  const rows = await riverGauges({ bounds: PLACE.bounds, timeoutMs: 40_000 });
  const top = rows.find((row) => row.station === PLACE.river) ?? rows[0];
  return tile({
    value: rows.length,
    unit: rows.length === 1 ? 'gauge' : 'gauges',
    label: top ? `${top.name} · ${top.stageM.toFixed(2)} m` : `No NWPS gauges in ${PLACE.name}`,
    citation: citeOf(top) || 'NOAA National Water Prediction Service',
    t: top?.t,
    digits: 0,
  });
}

async function loadWaterGauges() {
  const rows = await waterGauges({ bounds: PLACE.bounds, skipWells: true, timeoutMs: 60_000 });
  const flow = rows.flatMap((row) => row.readings.filter((reading) => reading.param === 'Flow'));
  return tile({
    value: rows.length,
    unit: rows.length === 1 ? 'site' : 'sites',
    label: flow[0] ? `Flow ${flow[0].value.toFixed(1)} ${flow[0].unit}` : 'USGS continuous',
    citation: citeOf(rows) || 'U.S. Geological Survey',
    t: rows[0]?.t,
    digits: 0,
  });
}

async function loadBikes() {
  if (!PLACE.bikes) return unavailable(`No bike-share feed in ${PLACE.name}`);
  const rows = await gbfsStations({ ...PLACE.bikes, bounds: PLACE.bounds });
  const bikes = rows.reduce((n, row) => n + row.bikes, 0);
  const slots = rows.reduce((n, row) => n + (row.capacity ?? row.bikes + (row.docks ?? 0)), 0);
  const ranked = [...rows].sort((a, b) => b.bikes - a.bikes);
  return tile({
    value: bikes,
    unit: 'bikes',
    label: `${rows.length} docks · ${rows.reduce((n, row) => n + row.ebikes, 0)} e-bikes`,
    citation: citeOf(rows) || 'GBFS',
    series: sampleSeries(ranked.map((row) => row.bikes), 18),
    nowIndex: -1,
    meter: slots ? (bikes / slots) * 100 : undefined,
    t: rows[0]?.t,
    digits: 0,
  });
}

export const TILES = [
  { id: 'weather-now', domain: 'weather', name: 'Current weather', load: loadWeatherNow },
  { id: 'weather-forecast', domain: 'weather', name: 'Weather forecast', load: loadWeatherForecast },
  { id: 'forecast-wind', domain: 'weather', name: 'Forecast wind', load: loadForecastWind },
  { id: 'forecast-rain', domain: 'weather', name: 'Forecast rain', load: loadForecastRain },
  { id: 'forecast-high', domain: 'weather', name: 'Daily high', load: loadForecastHigh },
  { id: 'forecast-low', domain: 'weather', name: 'Daily low', load: loadForecastLow },
  { id: 'climate-history', domain: 'weather', name: 'Climate history', load: loadClimateHistory },
  { id: 'climate-normals', domain: 'weather', name: 'Climate normals', load: loadClimateNormals },
  { id: 'radar', domain: 'weather', name: 'Radar composite', load: loadRadar },
  { id: 'air-quality', domain: 'air', name: 'Air quality', load: loadAir },
  { id: 'air-uv', domain: 'air', name: 'UV index', load: loadAirUv },
  { id: 'air-pm25', domain: 'air', name: 'PM2.5', load: loadAirPm25 },
  { id: 'airnow-areas', domain: 'air', name: 'AirNow areas', load: loadAirNowAreas },
  { id: 'airnow-monitors', domain: 'air', name: 'AirNow monitors', load: loadAirNowMonitors },
  { id: 'radiation', domain: 'radiation', name: 'Radiation', load: loadRadiation },
  { id: 'alerts-active', domain: 'alerts', name: 'Active alerts', load: loadAlerts },
  { id: 'alerts-flood', domain: 'alerts', name: 'Flood alerts', load: loadAlertFlood },
  { id: 'alerts-severe', domain: 'alerts', name: 'Severe storms', load: loadAlertSevere },
  { id: 'alerts-winter', domain: 'alerts', name: 'Winter alerts', load: loadAlertWinter },
  { id: 'alerts-wind', domain: 'alerts', name: 'Wind alerts', load: loadAlertWind },
  { id: 'alerts-fire', domain: 'alerts', name: 'Fire weather', load: loadAlertFire },
  { id: 'alerts-marine', domain: 'alerts', name: 'Marine alerts', load: loadAlertMarine },
  { id: 'alerts-other', domain: 'alerts', name: 'Other alerts', load: loadAlertOther },
  { id: 'storm-reports', domain: 'alerts', name: 'Storm reports', load: loadStormReports },
  { id: 'earthquakes', domain: 'hazards', name: 'Earthquakes', load: loadQuakes },
  { id: 'fires', domain: 'hazards', name: 'Fires', load: loadFires },
  { id: 'space-weather', domain: 'space', name: 'Space weather', load: loadSpace },
  { id: 'river-gauge', domain: 'water', name: 'River gauge', load: loadRiverGauge },
  { id: 'river-gauges', domain: 'water', name: 'River gauges', load: loadRiverGauges },
  { id: 'water-gauges', domain: 'water', name: 'Water gauges', load: loadWaterGauges },
  { id: 'tide', domain: 'water', name: 'Tide gauge', load: loadTide },
  { id: 'tide-predictions', domain: 'water', name: 'Tide predictions', load: loadTidePredictions },
  { id: 'tide-datums', domain: 'water', name: 'Tide datums', load: loadTideDatums },
  { id: 'tide-flood-levels', domain: 'water', name: 'Tide flood stages', load: loadTideFlood },
  { id: 'water-temperature', domain: 'water', name: 'Water temperature', load: loadWaterTemp },
  { id: 'harbor-current', domain: 'water', name: 'Harbor current', load: loadHarborCurrent },
  { id: 'harbor-wind', domain: 'water', name: 'Harbor wind', load: loadHarborWind },
  { id: 'holidays', domain: 'calendar', name: 'Holidays', load: loadHolidays },
  { id: 'bike-stations', domain: 'transit', name: 'Bike stations', load: loadBikes },
];

export async function loadTile(spec) {
  const data = await spec.load();
  return { id: spec.id, domain: spec.domain, name: spec.name, ...data };
}

async function snapshotCity() {
  const out = {};
  for (const spec of TILES.filter((row) => tileVisible(row))) {
    try {
      out[spec.id] = await loadTile(spec);
    } catch (err) {
      out[spec.id] = {
        id: spec.id,
        domain: spec.domain,
        name: spec.name,
        error: err instanceof Error ? err.message : 'reading failed',
      };
    }
  }
  return out;
}

export async function snapshotTiles() {
  const out = {};
  for (const id of CITY_IDS) {
    setCity(id);
    out[id] = await snapshotCity();
  }
  setCity('chattanooga');
  return out;
}

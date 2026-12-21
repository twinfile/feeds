import '@local-hosting/waystone/ui/elements-lite/register';
import '@local-hosting/waystone/ui/theme.css';
import { barChart, radarChart } from './viz.mjs';
import { CITY_IDS, CITIES, PLACE, setCity } from './reading.mjs';
import { ALERT_KIND_ROWS, alertKindFromTile, alertKindTile, alertKindsFor } from './alerts.mjs';
import { loadTile, nextRandomTile, resetCityAlerts, TILES, tileVisible } from './tiles.mjs';
import { regionBbox, regionFeatureCollection, tileRegion } from './region.mjs';

const sheet = document.getElementById('sheet');
const citySplit = document.querySelector('.city-split');
const cityCurrent = document.getElementById('city-current');
const cityToggle = document.getElementById('city-toggle');
const cityMenu = document.getElementById('city-menu');
const alertSplit = document.querySelector('.alert-split');
const alertCurrent = document.getElementById('alert-current');
const alertToggle = document.getElementById('alert-toggle');
const alertMenu = document.getElementById('alert-menu');
const nextCard = document.getElementById('next-card');
const cityMap = document.getElementById('city-map');
let cityId = 'chattanooga';
let gen = 0;
let timer = 0;
let cardId = '';
let lastKey = '';

function formatValue(data) {
  if (typeof data.value === 'number' && Number.isFinite(data.value)) {
    const digits = data.digits ?? 1;
    return data.value.toFixed(digits);
  }
  if (typeof data.value === 'string' && data.value) return data.value;
  return '—';
}

function specById(id) {
  return TILES.find((spec) => spec.id === id) ?? TILES[0];
}

function cityCardIds() {
  return TILES.filter((spec) => tileVisible(spec)).map((spec) => spec.id);
}

function resetSheet(spec) {
  sheet.id = 'sheet';
  sheet.dataset.tile = spec.id;
  sheet.dataset.domain = spec.domain;
  sheet.querySelector('.kind').textContent = spec.domain;
  sheet.querySelector('h2').textContent = spec.name;
  sheet.querySelector('.value').textContent = '—';
  sheet.querySelector('.spark').innerHTML = '';
  sheet.querySelector('.spark').removeAttribute('hidden');
  sheet.querySelector('.radar').innerHTML = '';
  sheet.querySelector('.radar').setAttribute('hidden', '');
  const tip = sheet.querySelector('.chart-tip');
  tip.hidden = true;
  tip.textContent = '';
  sheet.querySelector('.label').textContent = spec.id;
  sheet.querySelector('.cite').textContent = 'waiting';
  sheet.querySelector('.cite').classList.remove('err');
  sheet.classList.remove('err');
}

function render(data) {
  const valueEl = sheet.querySelector('.value');
  const spark = sheet.querySelector('.spark');
  const radar = sheet.querySelector('.radar');
  const label = sheet.querySelector('.label');
  const cite = sheet.querySelector('.cite');
  const pill = sheet.querySelector('.pill');
  const text = formatValue(data);
  const unit = data.unit ? ` <small>${data.unit}</small>` : '';
  valueEl.innerHTML = `${text}${unit}`;
  valueEl.classList.toggle('text', typeof data.value === 'string');
  label.textContent = data.label || data.name || '';
  cite.textContent = data.citation || '';
  cite.classList.remove('err');
  sheet.classList.remove('err');
  if (data.image) {
    spark.setAttribute('hidden', '');
    spark.innerHTML = '';
    radar.removeAttribute('hidden');
    const tip = sheet.querySelector('.chart-tip');
    tip.hidden = true;
    tip.textContent = '';
    radarChart(radar, {
      image: data.image,
      bounds: data.bounds ?? PLACE.bounds,
    });
  } else {
    radar.setAttribute('hidden', '');
    radar.innerHTML = '';
    spark.removeAttribute('hidden');
    barChart(spark, data.series, data.nowIndex, data.unit);
  }
  const key = `${data.t ?? ''}:${text}`;
  if (lastKey && lastKey !== key) {
    pill.classList.remove('pulse');
    void pill.offsetWidth;
    pill.classList.add('pulse');
  }
  lastKey = key;
}

function fail(err, fallback) {
  if (fallback && !fallback.error) {
    render(fallback);
    sheet.querySelector('.cite').textContent = `${fallback.citation || ''} · snapshot`.trim();
    return;
  }
  const cite = sheet.querySelector('.cite');
  const raw = err instanceof Error ? err.message : (fallback?.error ?? 'reading failed');
  cite.textContent = raw.replace(/^fetch failed for https?:\/\/[^?\s]+(?:\?.*)?$/, 'reading unavailable');
  cite.classList.add('err');
  sheet.classList.add('err');
}

async function readSnapshot() {
  try {
    const res = await fetch('./snapshot.json');
    if (!res.ok) return {};
    return await res.json();
  } catch {
    return {};
  }
}

function snapshotFor(all, id) {
  if (all?.[id] && typeof all[id] === 'object' && !all[id].id) return all[id];
  if (id === 'chattanooga' && all?.['weather-now']) return all;
  return {};
}

function cityMenuOpen() {
  return !cityMenu.hidden;
}

function alertMenuOpen() {
  return !alertMenu.hidden;
}

function setCityMenu(open) {
  cityMenu.hidden = !open;
  cityCurrent.setAttribute('aria-expanded', open ? 'true' : 'false');
  cityToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
}

function setAlertMenu(open) {
  alertMenu.hidden = !open;
  alertCurrent.setAttribute('aria-expanded', open ? 'true' : 'false');
  alertToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
}

function paintTabs() {
  cityCurrent.textContent = PLACE.name;
  for (const item of cityMenu.querySelectorAll('[data-city]')) {
    const selected = item.dataset.city === cityId;
    item.closest('li').hidden = selected;
    item.setAttribute('aria-selected', selected ? 'true' : 'false');
  }
  setCityMenu(false);
}

function alertsAvailable() {
  return Boolean(PLACE.zones?.length);
}

function paintAlerts() {
  const available = alertsAvailable();
  alertSplit.hidden = !available;
  const kind = alertKindFromTile(cardId);
  const row = ALERT_KIND_ROWS.find((item) => item.id === kind);
  alertCurrent.textContent = row?.name ?? 'Alerts';
  const offered = new Set(alertKindsFor(PLACE).map((item) => item.id));
  for (const item of alertMenu.querySelectorAll('[data-alert]')) {
    const selected = item.dataset.alert === kind;
    const allowed = offered.has(item.dataset.alert);
    item.closest('li').hidden = selected || !allowed;
    item.setAttribute('aria-selected', selected ? 'true' : 'false');
  }
  setAlertMenu(false);
}

function emergeSheet() {
  sheet.classList.remove('is-open');
  requestAnimationFrame(() => {
    requestAnimationFrame(() => sheet.classList.add('is-open'));
  });
}

async function showRegionOnMap(region) {
  if (!cityMap || !region) return;
  const started = Date.now();
  while (!cityMap.getMap?.() && Date.now() - started < 8000) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  if (typeof cityMap.whenStyleReady === 'function') await cityMap.whenStyleReady();
  const map = cityMap.getMap?.();
  if (!map) return;
  const data = regionFeatureCollection(region);
  const source = map.getSource?.('feed-h3');
  if (source?.setData) source.setData(data);
  else if (typeof map.addSource === 'function') {
    if (map.getLayer?.('feed-h3-fill')) map.removeLayer('feed-h3-fill');
    if (map.getLayer?.('feed-h3-line')) map.removeLayer('feed-h3-line');
    if (map.getSource?.('feed-h3')) map.removeSource('feed-h3');
    map.addSource('feed-h3', { type: 'geojson', data });
    map.addLayer({
      id: 'feed-h3-fill',
      type: 'fill',
      source: 'feed-h3',
      paint: { 'fill-color': '#3b82f6', 'fill-opacity': 0.18 },
    });
    map.addLayer({
      id: 'feed-h3-line',
      type: 'line',
      source: 'feed-h3',
      paint: { 'line-color': '#1d4ed8', 'line-width': 2 },
    });
  }
  const bbox = regionBbox(region);
  if (typeof cityMap.setBounds === 'function' && bbox.every(Number.isFinite)) {
    const maxZoom = region.resolution >= 8 ? 15 : 12;
    await cityMap.setBounds(bbox, {
      padding: { top: 72, right: 56, bottom: 460, left: 56 },
      duration: 280,
      maxZoom,
    });
  }
}

async function showCityMap(place) {
  if (!cityMap) return;
  const zoom = place.id === 'boston' ? 10 : 11;
  cityMap.setAttribute('lat', String(place.at.lat));
  cityMap.setAttribute('lng', String(place.at.lon));
  cityMap.setAttribute('zoom', String(zoom));
  const started = Date.now();
  while (!cityMap.getMap?.() && Date.now() - started < 8000) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  if (typeof cityMap.whenStyleReady === 'function') await cityMap.whenStyleReady();
}

async function loadCard(spec, snapshot, token) {
  try {
    const data = await loadTile(spec);
    if (token !== gen) return;
    render(data);
  } catch (err) {
    if (token !== gen) return;
    fail(err, snapshot[spec.id]);
  }
}

async function showCard(id, snapshot, { emerge = true } = {}) {
  const spec = specById(id);
  cardId = spec.id;
  lastKey = '';
  paintAlerts();
  resetSheet(spec);
  const row = snapshot[spec.id];
  if (row && !row.error) render(row);
  if (emerge) emergeSheet();
  void showRegionOnMap(tileRegion(spec.id, PLACE));
  const token = ++gen;
  await loadCard(spec, snapshot, token);
}

async function showCity(id, all) {
  cityId = CITY_IDS.includes(id) ? id : 'chattanooga';
  setCity(cityId);
  resetCityAlerts();
  paintTabs();
  paintAlerts();
  void showCityMap(PLACE);
  if (location.hash.slice(1) !== cityId) history.replaceState(null, '', `#${cityId}`);
  const snapshot = snapshotFor(all, cityId);
  const nextId = nextRandomTile(cityCardIds(), '');
  await showCard(nextId, snapshot);
}

async function showAlertKind(kind, all) {
  if (!alertsAvailable()) return;
  const snapshot = snapshotFor(all, cityId);
  await showCard(alertKindTile(kind), snapshot);
}

async function jumpRandom(all) {
  const snapshot = snapshotFor(all, cityId);
  const nextId = nextRandomTile(cityCardIds(), cardId);
  await showCard(nextId, snapshot);
}

const snapshot = await readSnapshot();
const hash = location.hash.slice(1);
const start = CITY_IDS.includes(hash) ? hash : PLACE.id;
cityCurrent.addEventListener('click', () => {
  setAlertMenu(false);
  setCityMenu(!cityMenuOpen());
});
cityToggle.addEventListener('click', () => {
  setAlertMenu(false);
  setCityMenu(!cityMenuOpen());
});
cityMenu.addEventListener('click', (event) => {
  const button = event.target.closest('[data-city]');
  if (!button) return;
  setCityMenu(false);
  void showCity(button.dataset.city, snapshot);
});
alertCurrent.addEventListener('click', () => {
  setCityMenu(false);
  setAlertMenu(!alertMenuOpen());
});
alertToggle.addEventListener('click', () => {
  setCityMenu(false);
  setAlertMenu(!alertMenuOpen());
});
alertMenu.addEventListener('click', (event) => {
  const button = event.target.closest('[data-alert]');
  if (!button) return;
  setAlertMenu(false);
  void showAlertKind(button.dataset.alert, snapshot);
});
document.addEventListener('click', (event) => {
  if (cityMenuOpen() && !citySplit.contains(event.target)) setCityMenu(false);
  if (alertMenuOpen() && !alertSplit.contains(event.target)) setAlertMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  setCityMenu(false);
  setAlertMenu(false);
});
nextCard.addEventListener('click', () => {
  void jumpRandom(snapshot);
});
await showCity(start, snapshot);
timer = setInterval(() => {
  const spec = specById(cardId);
  void loadCard(spec, snapshotFor(snapshot, cityId), gen);
}, 30_000);
void timer;
void CITIES;

import '@local-hosting/waystone/ui/elements-lite/register';
import '@local-hosting/waystone/ui/theme.css';
import {
  Bike,
  Calendar,
  ChevronDown,
  CloudSun,
  createElement,
  Droplet,
  Orbit,
  Radiation,
  TriangleAlert,
  Wind,
  Zap,
} from 'lucide';
import { barChart, radarChart } from './viz.mjs';
import { CITY_IDS, CITIES, PLACE, setCity } from './reading.mjs';
import { ALERT_KIND_ROWS, alertKindFromTile, alertKindTile, alertKindsFor } from './alerts.mjs';
import { cardHasData, loadTile, nextRandomTile, resetCityAlerts, TILES, tileVisible } from './tiles.mjs';
import { flowArrow, regionBbox, regionFeatureCollection, resolveTileRegion } from './region.mjs';

const DOMAIN_ICON = {
  weather: CloudSun,
  air: Wind,
  radiation: Radiation,
  alerts: TriangleAlert,
  hazards: Zap,
  space: Orbit,
  water: Droplet,
  calendar: Calendar,
  transit: Bike,
};

function iconSvg(node, size) {
  return createElement(node, { width: size, height: size, 'aria-hidden': 'true' });
}

function setKindIcon(kindIcon, domain) {
  kindIcon.replaceChildren(iconSvg(DOMAIN_ICON[domain] ?? DOMAIN_ICON.weather, 16));
}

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
let sourceTimer = 0;
const pill = sheet.querySelector('.pill');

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
  const kindIcon = sheet.querySelector('.kind-icon');
  kindIcon.dataset.domain = spec.domain;
  kindIcon.setAttribute('aria-label', spec.domain);
  setKindIcon(kindIcon, spec.domain);
  sheet.querySelector('h2').textContent = spec.name;
  sheet.querySelector('.value').textContent = '—';
  sheet.querySelector('.spark').innerHTML = '';
  sheet.querySelector('.spark').removeAttribute('hidden');
  sheet.querySelector('.radar').innerHTML = '';
  sheet.querySelector('.radar').setAttribute('hidden', '');
  const tip = sheet.querySelector('.chart-tip');
  tip.hidden = true;
  tip.textContent = '';
  sheet.querySelector('.cite').textContent = 'waiting';
  sheet.querySelector('.cite').classList.remove('err');
  sheet.classList.remove('err');
  hideSource();
  void showFlowOnMap(null);
}

function hideSource() {
  sheet.classList.remove('is-source');
  clearTimeout(sourceTimer);
  sourceTimer = 0;
}

function revealSource({ hold = false } = {}) {
  sheet.classList.add('is-source');
  clearTimeout(sourceTimer);
  sourceTimer = hold ? 0 : setTimeout(hideSource, 2800);
}

function toggleSource() {
  if (sheet.classList.contains('is-source') && !sheet.classList.contains('err')) {
    hideSource();
    return;
  }
  revealSource({ hold: sheet.classList.contains('err') });
}

function render(data) {
  const valueEl = sheet.querySelector('.value');
  const spark = sheet.querySelector('.spark');
  const radar = sheet.querySelector('.radar');
  const cite = sheet.querySelector('.cite');
  const text = formatValue(data);
  const unit = data.unit && typeof data.value === 'number' ? ` <small>${data.unit}</small>` : '';
  valueEl.innerHTML = `${text}${unit}`;
  valueEl.classList.toggle('text', typeof data.value === 'string');
  cite.textContent = data.citation || '';
  cite.classList.remove('err');
  sheet.classList.remove('err');
  hideSource();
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
    barChart(spark, data.series, data.nowIndex, data.unit, data.axis, data.tips);
  }
  const key = `${data.t ?? ''}:${text}`;
  if (lastKey && lastKey !== key) {
    pill.classList.remove('pulse');
    void pill.offsetWidth;
    pill.classList.add('pulse');
  }
  lastKey = key;
  void showFlowOnMap(flowFrom(data));
}

function flowFrom(data) {
  if (!Number.isFinite(data?.towardDeg) || data.at?.lat == null || data.at?.lon == null) return null;
  const speedMps = typeof data.value === 'number' && Number.isFinite(data.value) ? data.value : 0;
  return { at: data.at, towardDeg: data.towardDeg, speedMps };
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

async function readyMap() {
  if (!cityMap) return null;
  const started = Date.now();
  while (!cityMap.getMap?.() && Date.now() - started < 8000) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  if (typeof cityMap.whenStyleReady === 'function') await cityMap.whenStyleReady();
  return cityMap.getMap?.() ?? null;
}

function clearFlow(map) {
  for (const id of ['feed-current-head', 'feed-current-line', 'feed-current-dot']) {
    if (map.getLayer?.(id)) map.removeLayer(id);
  }
  if (map.getSource?.('feed-current')) map.removeSource('feed-current');
}

async function showFlowOnMap(flow) {
  const map = await readyMap();
  if (!map) return;
  if (!flow) {
    clearFlow(map);
    return;
  }
  const data = flowArrow(flow.at, flow.towardDeg, flow.speedMps);
  const source = map.getSource?.('feed-current');
  if (source?.setData) source.setData(data);
  else if (typeof map.addSource === 'function') {
    clearFlow(map);
    map.addSource('feed-current', { type: 'geojson', data });
    map.addLayer({
      id: 'feed-current-line',
      type: 'line',
      source: 'feed-current',
      filter: ['==', ['get', 'kind'], 'shaft'],
      paint: { 'line-color': '#0f766e', 'line-width': 4, 'line-opacity': 0.95 },
    });
    map.addLayer({
      id: 'feed-current-head',
      type: 'line',
      source: 'feed-current',
      filter: ['==', ['get', 'kind'], 'head'],
      paint: { 'line-color': '#0f766e', 'line-width': 4, 'line-opacity': 0.95 },
    });
    map.addLayer({
      id: 'feed-current-dot',
      type: 'circle',
      source: 'feed-current',
      filter: ['==', ['get', 'kind'], 'station'],
      paint: { 'circle-radius': 6, 'circle-color': '#0f766e', 'circle-stroke-width': 2, 'circle-stroke-color': '#ffffff' },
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

async function readFilled(id, snapshot) {
  const spec = specById(id);
  try {
    const live = await loadTile(spec);
    if (cardHasData(live)) return live;
  } catch {
    const row = snapshot[spec.id];
    if (cardHasData(row)) {
      return { ...row, citation: `${row.citation || ''} · snapshot`.trim() };
    }
  }
  const row = snapshot[spec.id];
  if (cardHasData(row)) return row;
  return null;
}

async function firstFilled(startId, snapshot, token) {
  const ids = cityCardIds();
  let id = startId;
  const seen = new Set();
  while (id && !seen.has(id) && token === gen) {
    seen.add(id);
    const data = await readFilled(id, snapshot);
    if (data) return data;
    id = nextRandomTile(ids, id);
    if (seen.size >= ids.length) break;
  }
  return null;
}

async function loadCard(spec, snapshot, token) {
  const data = await readFilled(spec.id, snapshot);
  if (token !== gen) return;
  if (data) {
    render(data);
    return;
  }
  const next = await firstFilled(nextRandomTile(cityCardIds(), spec.id), snapshot, token);
  if (token !== gen || !next) return;
  await showCard(next.id, snapshot, { emerge: false });
}

async function showCard(id, snapshot, { emerge = true } = {}) {
  const token = ++gen;
  const data = await firstFilled(id, snapshot, token);
  if (token !== gen || !data) return;
  const spec = specById(data.id);
  cardId = spec.id;
  lastKey = '';
  paintAlerts();
  resetSheet(spec);
  render(data);
  if (emerge) emergeSheet();
  void resolveTileRegion(spec.id, PLACE).then((region) => {
    if (token !== gen) return;
    return showRegionOnMap(region);
  });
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

cityToggle.replaceChildren(iconSvg(ChevronDown, 12));
alertToggle.replaceChildren(iconSvg(ChevronDown, 12));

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
pill.addEventListener('click', () => {
  toggleSource();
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

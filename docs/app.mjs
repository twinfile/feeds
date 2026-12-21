import '@local-hosting/waystone/ui/elements-lite/register';
import '@local-hosting/waystone/ui/theme.css';
import { barRects, seriesMeter } from './spark.mjs';
import { CITY_IDS, CITIES, PLACE, setCity } from './reading.mjs';
import { loadTile, resetCityAlerts, TILES, tileVisible, CITY_TILES } from './tiles.mjs';
import { regionBbox, regionFeatureCollection, regionSvg, tileRegion } from './region.mjs';

const board = document.getElementById('board');
const tabs = document.getElementById('cities');
const cityMap = document.getElementById('city-map');
const live = new Map();
let cityId = 'chattanooga';
let gen = 0;
let timer = 0;
let focusId = '';
let focusFrame = 0;

function formatValue(data) {
  if (typeof data.value === 'number' && Number.isFinite(data.value)) {
    const digits = data.digits ?? 1;
    return data.value.toFixed(digits);
  }
  if (typeof data.value === 'string' && data.value) return data.value;
  return '—';
}

function barMarkup(series, nowIndex) {
  return barRects(series ?? [], 220, 56, 2, nowIndex).map((bar) => (
    `<rect class="bar${bar.now ? ' now' : ''}" x="${bar.x.toFixed(1)}" y="${bar.y.toFixed(1)}" width="${bar.w.toFixed(1)}" height="${bar.h.toFixed(1)}" rx="2"></rect>`
  )).join('');
}

function meterWidth(data) {
  if (typeof data.meter === 'number' && Number.isFinite(data.meter)) {
    return Math.max(8, Math.min(100, data.meter));
  }
  if (typeof data.value !== 'number' || !Number.isFinite(data.value)) return 18;
  const series = (data.series ?? []).filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (series.length) return seriesMeter(data.value, series);
  return 62;
}

function mount(spec) {
  const article = document.createElement('article');
  article.className = 'tile';
  article.id = spec.id;
  article.dataset.domain = spec.domain;
  article.innerHTML = `
    <p class="kind">${spec.domain}</p>
    <span class="pill"><i></i>LIVE</span>
    <h2>${spec.name}</h2>
    <div class="value">—</div>
    <svg class="spark" viewBox="0 0 220 56" preserveAspectRatio="none" role="img" aria-label="${spec.name} bars"></svg>
    <img class="radar" alt="" hidden>
    <div class="h3" hidden>
      <p class="h3-kicker">H3 region</p>
      <svg class="h3-hex" viewBox="0 0 120 104" role="img" aria-label="H3 region"></svg>
      <p class="h3-id"></p>
      <p class="h3-scope"></p>
    </div>
    <div class="meta"><span class="label">${spec.id}</span><span class="cite">waiting</span></div>
    <div class="meter" aria-hidden="true"><span></span></div>
  `;
  board.append(article);
  return article;
}

function resetBoard() {
  live.clear();
  for (const spec of TILES) {
    const article = document.getElementById(spec.id);
    article.querySelector('.value').textContent = '—';
    article.querySelector('.spark').innerHTML = '';
    article.querySelector('.radar').hidden = true;
    article.querySelector('.label').textContent = spec.id;
    article.querySelector('.cite').textContent = 'waiting';
    article.querySelector('.cite').classList.remove('err');
    article.querySelector('.meter span').style.width = '18%';
    article.classList.remove('err');
  }
}

function render(article, data) {
  const valueEl = article.querySelector('.value');
  const spark = article.querySelector('.spark');
  const radar = article.querySelector('.radar');
  const label = article.querySelector('.label');
  const cite = article.querySelector('.cite');
  const pill = article.querySelector('.pill');
  const meter = article.querySelector('.meter span');
  const text = formatValue(data);
  const unit = data.unit ? ` <small>${data.unit}</small>` : '';
  valueEl.innerHTML = `${text}${unit}`;
  valueEl.classList.toggle('text', typeof data.value === 'string');
  label.textContent = data.label || data.name || '';
  cite.textContent = data.citation || '';
  cite.classList.remove('err');
  article.classList.remove('err');
  meter.style.width = `${meterWidth(data)}%`;
  if (data.image) {
    radar.hidden = false;
    radar.src = data.image;
    radar.alt = data.label || 'Radar';
    spark.innerHTML = '';
  } else {
    radar.hidden = true;
    spark.innerHTML = barMarkup(data.series, data.nowIndex);
  }
  const key = `${data.t ?? ''}:${text}`;
  const prev = live.get(article.id);
  if (prev && prev !== key) {
    pill.classList.remove('pulse');
    void pill.offsetWidth;
    pill.classList.add('pulse');
  }
  live.set(article.id, key);
}

function fail(article, err, fallback) {
  if (fallback && !fallback.error) {
    render(article, fallback);
    article.querySelector('.cite').textContent = `${fallback.citation || ''} · snapshot`.trim();
    return;
  }
  const cite = article.querySelector('.cite');
  const raw = err instanceof Error ? err.message : (fallback?.error ?? 'reading failed');
  cite.textContent = raw.replace(/^fetch failed for https?:\/\/[^?\s]+(?:\?.*)?$/, 'reading unavailable');
  cite.classList.add('err');
  article.classList.add('err');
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

function paintTabs() {
  for (const button of tabs.querySelectorAll('[data-city]')) {
    button.setAttribute('aria-selected', button.dataset.city === cityId ? 'true' : 'false');
  }
}

function visibleTiles() {
  return [...board.querySelectorAll('.tile')].filter((article) => !article.hidden);
}

function paintTiles() {
  const order = CITY_TILES[cityId] ?? CITY_TILES.chattanooga;
  for (const spec of TILES) {
    const article = document.getElementById(spec.id);
    if (article) article.hidden = !tileVisible(spec);
  }
  for (const id of order) {
    const article = document.getElementById(id);
    if (article) board.append(article);
  }
}

function snapTile(article) {
  if (!article) return;
  const boardRect = board.getBoundingClientRect();
  const rect = article.getBoundingClientRect();
  const delta = (rect.left + rect.width / 2) - (boardRect.left + boardRect.width / 2);
  board.scrollLeft += delta;
}

function paintRegion(article, region) {
  const box = article.querySelector('.h3');
  box.hidden = false;
  article.querySelector('.h3-id').textContent = region.cells.length > 1
    ? `${region.primary} +${region.cells.length - 1}`
    : region.primary;
  article.querySelector('.h3-scope').textContent = region.caption;
  article.querySelector('.h3-hex').innerHTML = regionSvg(region);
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
      padding: { top: 72, right: 56, bottom: 360, left: 56 },
      duration: 280,
      maxZoom,
    });
  }
}

function nearestTile() {
  const tiles = visibleTiles();
  if (!tiles.length) return null;
  const boardRect = board.getBoundingClientRect();
  const focusX = boardRect.left + boardRect.width / 2;
  let best = tiles[0];
  let bestDist = Infinity;
  for (const tile of tiles) {
    const rect = tile.getBoundingClientRect();
    const dist = Math.abs(rect.left + rect.width / 2 - focusX);
    if (dist < bestDist) {
      best = tile;
      bestDist = dist;
    }
  }
  return best;
}

function focusTile(article) {
  if (!article) return;
  for (const tile of visibleTiles()) {
    const on = tile === article;
    tile.classList.toggle('is-focus', on);
    tile.querySelector('.h3').hidden = !on;
  }
  if (article.id === focusId) return;
  focusId = article.id;
  const region = tileRegion(article.id, PLACE);
  paintRegion(article, region);
  void showRegionOnMap(region);
  requestAnimationFrame(() => snapTile(article));
}

function updateCarouselFocus() {
  focusFrame = 0;
  focusTile(nearestTile());
}

function queueCarouselFocus() {
  if (focusFrame) return;
  focusFrame = requestAnimationFrame(updateCarouselFocus);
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

async function tick(snapshot, token) {
  resetCityAlerts();
  await Promise.all(TILES.filter((spec) => tileVisible(spec)).map(async (spec) => {
    const article = document.getElementById(spec.id);
    try {
      const data = await loadTile(spec);
      if (token !== gen) return;
      render(article, data);
    } catch (err) {
      if (token !== gen) return;
      fail(article, err, snapshot[spec.id]);
    }
  }));
}

async function showCity(id, all) {
  cityId = CITY_IDS.includes(id) ? id : 'chattanooga';
  setCity(cityId);
  resetCityAlerts();
  paintTabs();
  paintTiles();
  focusId = '';
  snapTile(visibleTiles()[0]);
  void showCityMap(PLACE);
  resetBoard();
  const token = ++gen;
  const snapshot = snapshotFor(all, cityId);
  for (const spec of TILES.filter((spec) => tileVisible(spec))) {
    const row = snapshot[spec.id];
    if (row && !row.error) render(document.getElementById(spec.id), row);
  }
  if (location.hash.slice(1) !== cityId) history.replaceState(null, '', `#${cityId}`);
  snapTile(visibleTiles()[0]);
  queueCarouselFocus();
  await tick(snapshot, token);
}

for (const spec of TILES) mount(spec);
const snapshot = await readSnapshot();
const hash = location.hash.slice(1);
const start = CITY_IDS.includes(hash) ? hash : PLACE.id;
tabs.addEventListener('click', (event) => {
  const button = event.target.closest('[data-city]');
  if (!button) return;
  void showCity(button.dataset.city, snapshot);
});
board.addEventListener('scroll', queueCarouselFocus, { passive: true });
board.addEventListener('scrollend', () => snapTile(nearestTile()));
board.addEventListener('wheel', (event) => {
  if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
  board.scrollLeft += event.deltaY;
  event.preventDefault();
}, { passive: false });
board.addEventListener('click', (event) => {
  const article = event.target.closest('.tile');
  if (!article || article.hidden) return;
  snapTile(article);
  queueCarouselFocus();
});
window.addEventListener('resize', queueCarouselFocus);
await showCity(start, snapshot);
timer = setInterval(() => tick(snapshotFor(snapshot, cityId), gen), 30_000);
void timer;
void CITIES;

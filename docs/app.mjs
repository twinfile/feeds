import '@local-hosting/waystone/ui/elements-lite/register';
import '@local-hosting/waystone/ui/theme.css';
import { barRects } from './spark.mjs';
import { CITY_IDS, CITIES, PLACE, setCity } from './reading.mjs';
import { loadTile, resetCityAlerts, TILES, tileVisible } from './tiles.mjs';

const board = document.getElementById('board');
const tabs = document.getElementById('cities');
const cityMap = document.getElementById('city-map');
const live = new Map();
let cityId = 'chattanooga';
let gen = 0;
let timer = 0;

function formatValue(data) {
  if (typeof data.value === 'number' && Number.isFinite(data.value)) {
    const digits = data.digits ?? 1;
    return data.value.toFixed(digits);
  }
  if (typeof data.value === 'string' && data.value) return data.value;
  return '—';
}

function barMarkup(series) {
  return barRects(series ?? [], 220, 56, 2).map((bar) => (
    `<rect class="bar${bar.now ? ' now' : ''}" x="${bar.x.toFixed(1)}" y="${bar.y.toFixed(1)}" width="${bar.w.toFixed(1)}" height="${bar.h.toFixed(1)}" rx="2"></rect>`
  )).join('');
}

function meterWidth(data) {
  if (typeof data.value !== 'number' || !Number.isFinite(data.value)) return 18;
  const series = (data.series ?? []).filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (series.length > 1) {
    const min = Math.min(...series);
    const max = Math.max(...series);
    const span = max - min || 1;
    return Math.max(8, Math.min(100, ((data.value - min) / span) * 100));
  }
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
    spark.innerHTML = barMarkup(data.series);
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
  cite.textContent = err instanceof Error ? err.message : (fallback?.error ?? 'reading failed');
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

function paintTiles() {
  for (const spec of TILES) {
    const article = document.getElementById(spec.id);
    if (article) article.hidden = !tileVisible(spec);
  }
}

function cityBbox(place) {
  return [place.bounds.west, place.bounds.south, place.bounds.east, place.bounds.north];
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
  if (typeof cityMap.setBounds === 'function') {
    await cityMap.setBounds(cityBbox(place), { padding: 56, duration: 0, maxZoom: 12 });
    return;
  }
  cityMap.setCenter?.(place.at.lat, place.at.lon);
  cityMap.setZoom?.(zoom);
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
  void showCityMap(PLACE);
  resetBoard();
  const token = ++gen;
  const snapshot = snapshotFor(all, cityId);
  for (const spec of TILES.filter((spec) => tileVisible(spec))) {
    const row = snapshot[spec.id];
    if (row && !row.error) render(document.getElementById(spec.id), row);
  }
  if (location.hash.slice(1) !== cityId) history.replaceState(null, '', `#${cityId}`);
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
await showCity(start, snapshot);
timer = setInterval(() => tick(snapshotFor(snapshot, cityId), gen), 30_000);
void timer;
void CITIES;

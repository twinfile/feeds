import { weatherForecast } from '../dist/weather/forecast.js';
import { weatherNow } from '../dist/weather/now.js';
import { PLACE, tileFrom } from './reading.mjs';
import { sparkPath } from './spark.mjs';

const ICONS = {
  clear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="4"/><path d="M12 2v2.4M12 19.6V22M2 12h2.4M19.6 12H22M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M19.1 4.9l-1.7 1.7M6.6 17.4l-1.7 1.7"/></svg>',
  cloudy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M7 17h10a4 4 0 0 0 .3-8 5.5 5.5 0 0 0-10.5 1.6A3.5 3.5 0 0 0 7 17z"/></svg>',
  fog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 10h16M6 14h12M8 18h8"/></svg>',
  rain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M7 14h10a4 4 0 0 0 .3-8 5.5 5.5 0 0 0-10.5 1.6A3.5 3.5 0 0 0 7 14z"/><path d="M9 17.5v2.2M12 17v3M15 17.5v2.2"/></svg>',
  snow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3v18M5 7.5l14 9M19 7.5l-14 9"/></svg>',
  sleet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M7 13h10a4 4 0 0 0 .3-8 5.5 5.5 0 0 0-10.5 1.6A3.5 3.5 0 0 0 7 13z"/><path d="M10 17l-1 3M14 16.5v3.2"/></svg>',
  thunder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M7 13h10a4 4 0 0 0 .3-8 5.5 5.5 0 0 0-10.5 1.6A3.5 3.5 0 0 0 7 13z"/><path d="M13 13l-3 5h3l-2 4"/></svg>',
};

const tile = document.getElementById('tile');
const icon = document.getElementById('icon');
const valueEl = document.getElementById('value');
const spark = document.getElementById('spark');
const label = document.getElementById('label');
const cite = document.getElementById('cite');
const live = [];
let lastKey = '';

function draw(series) {
  const { d, area, last } = sparkPath(series, 168, 36, 3);
  spark.innerHTML = d
    ? `<path class="fill" d="${area}"></path><path class="trace" d="${d}"></path><circle class="now" cx="${last[0]}" cy="${last[1]}" r="2.4"></circle>`
    : '';
}

function render(data) {
  const value = typeof data.value === 'number' ? data.value : null;
  if (value != null) {
    live.push(value);
    if (live.length > 18) live.shift();
  }
  const series = live.length >= 3 ? live : (data.series ?? []);
  const text = value == null ? '—' : value.toFixed(1);
  valueEl.innerHTML = `${text} <small>${data.unit ?? '°C'}</small>`;
  icon.innerHTML = ICONS[data.wx] ?? ICONS.cloudy;
  label.textContent = `${data.station ?? PLACE.station} · ${data.label ?? 'Station'}`;
  cite.textContent = data.citation || '';
  draw(series);
  const key = `${data.t}:${text}`;
  if (lastKey && lastKey !== key) {
    icon.classList.remove('pulse');
    void icon.offsetWidth;
    icon.classList.add('pulse');
  }
  lastKey = key;
  cite.classList.remove('err');
}

async function loadLiveTile() {
  const query = { at: PLACE.at, tz: PLACE.tz };
  const [now, forecast] = await Promise.all([
    weatherNow({ ...query, station: PLACE.station }),
    weatherForecast({ ...query, hours: 12 }),
  ]);
  return tileFrom(now, forecast);
}

async function tick() {
  try {
    render(await loadLiveTile());
  } catch (err) {
    cite.textContent = err instanceof Error ? err.message : 'reading failed';
    cite.classList.add('err');
    tile.classList.add('err');
  }
}

tick();
setInterval(tick, 20_000);

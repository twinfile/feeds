import {
  coordinatesToH3,
  h3GetResolution,
  h3ToBoundary,
  polygonToH3,
} from '@local-hosting/waystone/h3';

const POINT = { kind: 'point', resolution: 8, label: 'Point' };
const STATION = { kind: 'station', resolution: 9, label: 'Station' };
const BOUNDS = { kind: 'bounds', label: 'City bounds' };
const ZONES = { kind: 'zones', label: 'Alert zones' };
const AREAS = { kind: 'areas', label: 'Forecast areas' };
const EARTH_M = 6371000;
const TILE_AT = {
  'weather-now': 'stationAt',
  'climate-history': 'stationAt',
  'river-gauge': 'riverAt',
  tide: 'tideAt',
  'tide-predictions': 'tideAt',
  'tide-datums': 'tideAt',
  'tide-flood-levels': 'tideAt',
  'water-temperature': 'waterTempAt',
  'harbor-current': 'currentAt',
  'harbor-wind': 'windAt',
};
const COUNTRY_BOUNDS = {
  US: { south: 24.4, west: -124.8, north: 49.4, east: -66.9 },
  JP: { south: 30.0, west: 129.0, north: 45.6, east: 146.0 },
  AE: { south: 22.6, west: 51.5, north: 26.1, east: 56.4 },
  CA: { south: 41.7, west: -141.0, north: 70.0, east: -52.0 },
};
const zoneMemo = new Map();

/** Geographic scope each live tile applies to. */
export const TILE_SCOPE = {
  'weather-now': STATION,
  'weather-forecast': POINT,
  'forecast-wind': POINT,
  'forecast-rain': POINT,
  'forecast-high': POINT,
  'forecast-low': POINT,
  'climate-history': STATION,
  'climate-normals': AREAS,
  radar: BOUNDS,
  'air-quality': POINT,
  'air-uv': POINT,
  'air-pm25': POINT,
  'airnow-areas': AREAS,
  'airnow-monitors': BOUNDS,
  'safecast-air': { kind: 'radius', km: 80, resolution: 4, label: '80 km radius' },
  airnote: { kind: 'radius', km: 80, resolution: 4, label: '80 km radius' },
  radiation: { kind: 'radius', km: 80, resolution: 4, label: '80 km radius' },
  'alerts-active': ZONES,
  'alerts-flood': ZONES,
  'alerts-severe': ZONES,
  'alerts-winter': ZONES,
  'alerts-wind': ZONES,
  'alerts-fire': ZONES,
  'alerts-marine': ZONES,
  'alerts-other': ZONES,
  'storm-reports': BOUNDS,
  earthquakes: { kind: 'radius', km: 400, resolution: 2, label: '400 km radius' },
  fires: BOUNDS,
  'space-weather': { kind: 'point', resolution: 4, label: 'Regional point' },
  'river-gauge': STATION,
  'river-gauges': BOUNDS,
  'water-gauges': BOUNDS,
  tide: STATION,
  'tide-predictions': STATION,
  'tide-datums': STATION,
  'tide-flood-levels': STATION,
  'water-temperature': STATION,
  'harbor-current': STATION,
  'harbor-wind': STATION,
  holidays: { kind: 'country', resolution: 1, label: 'Country' },
  'bike-stations': BOUNDS,
};

function boundsPolygon(bounds) {
  return {
    type: 'Polygon',
    coordinates: [[
      [bounds.west, bounds.south],
      [bounds.east, bounds.south],
      [bounds.east, bounds.north],
      [bounds.west, bounds.north],
      [bounds.west, bounds.south],
    ]],
  };
}

function uniqueCells(cells) {
  return [...new Set(cells.filter(Boolean))];
}

function offsetPoint(lat, lon, bearingDeg, meters) {
  const br = (bearingDeg * Math.PI) / 180;
  const lat1 = (lat * Math.PI) / 180;
  const lon1 = (lon * Math.PI) / 180;
  const ang = meters / EARTH_M;
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(ang) + Math.cos(lat1) * Math.sin(ang) * Math.cos(br),
  );
  const lon2 = lon1 + Math.atan2(
    Math.sin(br) * Math.sin(ang) * Math.cos(lat1),
    Math.cos(ang) - Math.sin(lat1) * Math.sin(lat2),
  );
  return [(lon2 * 180) / Math.PI, (lat2 * 180) / Math.PI];
}

function radiusPolygon(at, km) {
  const ring = [];
  for (let i = 0; i <= 48; i += 1) ring.push(offsetPoint(at.lat, at.lon, (360 * i) / 48, km * 1000));
  return { type: 'Polygon', coordinates: [ring] };
}

function polygonsOf(geometry) {
  if (!geometry) return [];
  if (geometry.type === 'Polygon') return [geometry];
  if (geometry.type === 'MultiPolygon') {
    return (geometry.coordinates ?? []).map((coordinates) => ({ type: 'Polygon', coordinates }));
  }
  return [];
}

function coverPolygons(polygons, maxRes, minRes, maxCells) {
  for (let resolution = maxRes; resolution >= minRes; resolution -= 1) {
    const cells = uniqueCells(polygons.flatMap((polygon) => polygonToH3(polygon, resolution)));
    if (cells.length > 0 && cells.length <= maxCells) return { cells, resolution };
  }
  const resolution = minRes;
  return { cells: uniqueCells(polygons.flatMap((polygon) => polygonToH3(polygon, resolution))), resolution };
}

function coverBounds(bounds, maxRes = 8, minRes = 4, maxCells = 28) {
  return coverPolygons([boundsPolygon(bounds)], maxRes, minRes, maxCells);
}

function pointCell(place, resolution) {
  return coordinatesToH3(resolution)([place.at.lat, place.at.lon]);
}

function tilePoint(tileId, place) {
  const key = TILE_AT[tileId];
  if (key && place[key]) return place[key];
  return place.at;
}

function isMarineZone(id) {
  return /^(ANZ|AMZ|PZZ|GMZ|LHZ|LMZ|LSZ|LOZ|LEZ|SLZ|PKZ|PHZ)/.test(id);
}

function tileZones(tileId, place) {
  const zones = place.zones ?? [];
  if (tileId === 'alerts-marine') {
    const marine = zones.filter(isMarineZone);
    return marine.length ? marine : zones;
  }
  if (tileId.startsWith('alerts-') && tileId !== 'alerts-active') {
    return zones.filter((id) => !isMarineZone(id));
  }
  return zones;
}

function zoneUrl(id) {
  const kind = id.charAt(2) === 'C' ? 'county' : 'forecast';
  return `https://api.weather.gov/zones/${kind}/${id}`;
}

async function zonePolygons(id, fetchImpl) {
  if (zoneMemo.has(id)) return zoneMemo.get(id);
  const pending = (async () => {
    const res = await fetchImpl(zoneUrl(id), { headers: { accept: 'application/geo+json' } });
    if (!res.ok) throw new Error(`zone ${id} ${res.status}`);
    const body = await res.json();
    return polygonsOf(body.geometry);
  })();
  zoneMemo.set(id, pending);
  try {
    return await pending;
  } catch (err) {
    zoneMemo.delete(id);
    throw err;
  }
}

/** H3 cells for the region a tile query applies to in this city. */
export function tileRegion(tileId, place) {
  const scope = TILE_SCOPE[tileId] ?? POINT;
  if (scope.kind === 'radius') {
    const covered = coverPolygons([radiusPolygon(place.at, scope.km)], scope.resolution, Math.max(1, scope.resolution - 2), 40);
    const cells = covered.cells.length ? covered.cells : [pointCell(place, covered.resolution)];
    return regionOf(scope, cells, covered.resolution, place);
  }
  if (scope.kind === 'country') {
    const bounds = COUNTRY_BOUNDS[place.country];
    if (bounds) {
      const covered = coverBounds(bounds, 2, 0, 48);
      const cells = covered.cells.length ? covered.cells : [pointCell(place, covered.resolution)];
      return regionOf(scope, cells, covered.resolution, place);
    }
  }
  if (scope.kind === 'bounds' || scope.kind === 'zones' || scope.kind === 'areas') {
    const covered = coverBounds(place.bounds);
    const cells = covered.cells.length ? covered.cells : [pointCell(place, covered.resolution)];
    return regionOf(scope, cells, covered.resolution, place);
  }
  const resolution = scope.resolution ?? POINT.resolution;
  const at = tilePoint(tileId, place);
  const cells = [coordinatesToH3(resolution)([at.lat, at.lon])];
  return regionOf(scope, cells, resolution, place);
}

/** Resolve zone tiles against NWS polygons, falling back to the city cover. */
export async function resolveTileRegion(tileId, place, fetchImpl = fetch) {
  const scope = TILE_SCOPE[tileId] ?? POINT;
  if (scope.kind !== 'zones') return tileRegion(tileId, place);
  const zones = tileZones(tileId, place);
  if (!zones.length) return tileRegion(tileId, place);
  try {
    const polygons = (await Promise.all(zones.map((id) => zonePolygons(id, fetchImpl)))).flat();
    if (!polygons.length) return tileRegion(tileId, place);
    const covered = coverPolygons(polygons, 6, 3, 48);
    if (!covered.cells.length) return tileRegion(tileId, place);
    return regionOf(scope, covered.cells, covered.resolution, place);
  } catch {
    return tileRegion(tileId, place);
  }
}

/** GeoJSON arrow at a current meter, pointing toward `towardDeg`. */
export function flowArrow(at, towardDeg, speedMps = 0) {
  const meters = Math.max(550, Math.min(2400, 650 + Number(speedMps) * 1400));
  const start = [at.lon, at.lat];
  const tip = offsetPoint(at.lat, at.lon, towardDeg, meters);
  const head = meters * 0.28;
  const left = offsetPoint(tip[1], tip[0], (towardDeg + 150) % 360, head);
  const right = offsetPoint(tip[1], tip[0], (towardDeg + 210) % 360, head);
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { kind: 'shaft' },
        geometry: { type: 'LineString', coordinates: [start, tip] },
      },
      {
        type: 'Feature',
        properties: { kind: 'head' },
        geometry: { type: 'LineString', coordinates: [left, tip, right] },
      },
      {
        type: 'Feature',
        properties: { kind: 'station' },
        geometry: { type: 'Point', coordinates: start },
      },
    ],
  };
}

function regionOf(scope, cells, resolution, place) {
  const primary = cells[0];
  const count = cells.length;
  const placeBit = scope.kind === 'country' ? place.country : place.name;
  return {
    kind: scope.kind,
    resolution: h3GetResolution(primary) || resolution,
    cells,
    primary,
    label: scope.label,
    caption: count > 1
      ? `${count} cells · res ${resolution} · ${placeBit}`
      : `res ${resolution} · ${scope.label} · ${placeBit}`,
  };
}

export function regionBbox(region) {
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const cell of region.cells) {
    for (const [lat, lon] of h3ToBoundary(cell)) {
      west = Math.min(west, lon);
      south = Math.min(south, lat);
      east = Math.max(east, lon);
      north = Math.max(north, lat);
    }
  }
  return [west, south, east, north];
}

export function regionFeatureCollection(region) {
  return {
    type: 'FeatureCollection',
    features: region.cells.map((cell) => {
      const ring = h3ToBoundary(cell).map(([lat, lon]) => [lon, lat]);
      const first = ring[0];
      const last = ring[ring.length - 1];
      if (first && last && (first[0] !== last[0] || first[1] !== last[1])) ring.push(first);
      return {
        type: 'Feature',
        properties: { h3: cell, primary: cell === region.primary },
        geometry: { type: 'Polygon', coordinates: [ring] },
      };
    }),
  };
}

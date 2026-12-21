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

/** Geographic scope each live tile applies to. */
export const TILE_SCOPE = {
  'weather-now': STATION,
  'weather-forecast': POINT,
  'forecast-wind': POINT,
  'forecast-rain': POINT,
  'forecast-high': POINT,
  'forecast-low': POINT,
  'climate-history': STATION,
  'climate-normals': STATION,
  radar: BOUNDS,
  'air-quality': POINT,
  'air-uv': POINT,
  'air-pm25': POINT,
  'airnow-areas': AREAS,
  'airnow-monitors': BOUNDS,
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
  holidays: { kind: 'country', resolution: 2, label: 'Country' },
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

function coverBounds(bounds) {
  const polygon = boundsPolygon(bounds);
  for (let resolution = 8; resolution >= 4; resolution -= 1) {
    const cells = uniqueCells(polygonToH3(polygon, resolution));
    if (cells.length > 0 && cells.length <= 28) return { cells, resolution };
  }
  const resolution = 5;
  return { cells: uniqueCells(polygonToH3(polygon, resolution)), resolution };
}

function pointCell(place, resolution) {
  return coordinatesToH3(resolution)([place.at.lat, place.at.lon]);
}

function tilePoint(tileId, place) {
  if (tileId === 'harbor-current' && place.currentAt) return place.currentAt;
  return place.at;
}

/** H3 cells for the region a tile query applies to in this city. */
export function tileRegion(tileId, place) {
  const scope = TILE_SCOPE[tileId] ?? POINT;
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

const EARTH_M = 6371000;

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

const AT = { lat: 35.0456, lon: -85.3097 };
const TZ = 'America/New_York';
const STATION = 'KCHA';

export const PLACE = { at: AT, tz: TZ, station: STATION };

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
    station: STATION,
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

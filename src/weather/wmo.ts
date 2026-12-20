import type { WeatherCondition } from '../types/weather.js';

/** WMO weather interpretation code → the condition living cities draw. */
export function fromWmo(code: number, cloud: number): WeatherCondition {
  if (code >= 95) return 'thunder';
  if ([56, 57, 66, 67].includes(code)) return 'sleet';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if ((code >= 51 && code <= 65) || (code >= 80 && code <= 82)) return 'rain';
  if (code === 45 || code === 48) return 'fog';
  return cloud >= 0.5 ? 'cloudy' : 'clear';
}

export const CONDITION_WORDS: Record<WeatherCondition, string> = {
  clear: 'Clear',
  cloudy: 'Cloudy',
  fog: 'Fog',
  rain: 'Rain',
  snow: 'Snow',
  sleet: 'Sleet',
  thunder: 'Thunderstorm',
};

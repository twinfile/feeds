import type { WeatherCondition } from '../types/weather.js';

export interface StationObs {
  t: number;
  from: 'nws' | 'awc';
  tempC?: number;
  dewC?: number;
  humidity?: number;
  windMps?: number;
  windDir?: number;
  gustMps?: number;
  pressureHpa?: number;
  visibilityM?: number;
  feelsC?: number;
  text?: string;
  wx?: WeatherCondition;
  layers: { amount: number; baseM?: number }[];
}

export const OKTA: Record<string, number> = {
  CLR: 0, SKC: 0, NSC: 0, CAVOK: 0, FEW: 0.19, SCT: 0.44, BKN: 0.75, OVC: 1, VV: 1,
};

export function relativeHumidity(tempC?: number, dewC?: number): number | undefined {
  if (tempC === undefined || dewC === undefined) return undefined;
  return Math.min(100, 100 * Math.exp((17.625 * dewC) / (243.04 + dewC) - (17.625 * tempC) / (243.04 + tempC)));
}

export function feelsLike(obs: StationObs): number | undefined {
  const t = obs.tempC, kmh = (obs.windMps ?? 0) * 3.6;
  if (t === undefined) return undefined;
  if (t <= 10 && kmh > 4.8) return 13.12 + 0.6215 * t - 11.37 * kmh ** 0.16 + 0.3965 * t * kmh ** 0.16;
  return obs.feelsC ?? (t < 26.7 ? t : undefined);
}

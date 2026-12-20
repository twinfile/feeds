import type { Citation, Point, RecordMeta } from './record.js';

export type WeatherCondition = 'clear' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'sleet' | 'thunder';

export interface WeatherNow extends RecordMeta {
  at: Point;
  citations: Citation[];
  tempC?: number;
  feelsC?: number;
  dewC?: number;
  humidity?: number;
  windMps?: number;
  windDir?: number;
  gustMps?: number;
  pressureHpa?: number;
  visibilityM?: number;
  cloud?: number;
  cloudLow?: number;
  cloudMid?: number;
  cloudHigh?: number;
  precipMmH?: number;
  rainMmH?: number;
  snowMmH?: number;
  snowDepthM?: number;
  text?: string;
  isDay?: boolean;
  wx: WeatherCondition;
}

export interface WeatherHour {
  t: number;
  tempC?: number;
  cloud?: number;
  precipMmH?: number;
  snowMmH?: number;
  windMps?: number;
  windDir?: number;
  wx: WeatherCondition;
  pop?: number;
}

export interface WeatherDay {
  date: string;
  minC?: number;
  maxC?: number;
  precipMm?: number;
  snowMm?: number;
}

export interface WeatherForecast extends RecordMeta {
  at: Point;
  hourly: WeatherHour[];
  daily: WeatherDay[];
}

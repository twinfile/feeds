import type { Bounds, RecordMeta } from './record.js';

export interface RadarFrame {
  t: number;
  url: string;
  tiles: string;
}

export interface RadarComposite extends RecordMeta {
  bounds: Bounds;
  width: number;
  height: number;
  url: string;
  tiles: string;
  frames: RadarFrame[];
}

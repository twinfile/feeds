import type { RecordMeta } from './record.js';

export interface Holiday extends RecordMeta {
  date: string;
  name: string;
  localName?: string;
  country: string;
  global: boolean;
  counties: string[];
  types: string[];
  endDate?: string;
  expected?: boolean;
}

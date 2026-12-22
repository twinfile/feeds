import type { RecordMeta } from './record.js';

export type IodaEntityType = 'country' | 'region' | 'asn' | 'geoasn';

export interface InternetOutage extends RecordMeta {
  source: 'cloudflare-radar' | 'ioda';
  title: string;
  detail?: string;
  start: number;
  end?: number;
  durationSec?: number;
  score?: number;
  location?: string;
  entityType?: IodaEntityType;
  entityCode?: string;
  signal?: string;
  method?: string;
  cause?: string;
  outageType?: string;
  locations?: string[];
  asns?: number[];
  url?: string;
}

export interface InternetReachability extends RecordMeta {
  entityType: IodaEntityType;
  entityCode: string;
  name?: string;
  bgpPrefixes24?: number;
  activeBlocks24?: number;
  telescope?: number;
  url?: string;
}

export interface AtlasProbeCensus extends RecordMeta {
  online: number;
  offline: number;
  droppedLastHour: number;
  networks: number;
  anchors: number;
  dropShare: number;
}

export interface RoutingVisibility extends RecordMeta {
  asn: string;
  visibleShare?: number;
  peersSeeing?: number;
  peersTotal?: number;
  prefixes4?: number;
  neighbours?: number;
  url?: string;
}

import { fill, SOURCES, withQuery } from '../catalog.js';
import { getBytes, getJson, getText } from '../http.js';
import type { FeedIo } from '../types/record.js';

export interface SourceCoopListQuery extends FeedIo {
  account: string;
  prefix: string;
}

function parseListKeys(xml: string): string[] {
  return [...xml.matchAll(/<Key>([^<]+)<\/Key>/g)].map((match) => match[1]!);
}

function parseContinuationToken(xml: string): string | undefined {
  return xml.match(/<NextContinuationToken>([^<]+)<\/NextContinuationToken>/)?.[1];
}

export function sourceCoopObjectUrl(account: string, objectKey: string): string {
  return fill(SOURCES.sourceCoop.object, { account, key: objectKey.replace(/^\/+/, '') }, false);
}

export function sourceCoopListUrl(account: string): string {
  return fill(SOURCES.sourceCoop.list, { account }, false);
}

/** Anonymous Source Cooperative object listing. */
export async function listSourceCoopKeys(query: SourceCoopListQuery): Promise<string[]> {
  const keys: string[] = [];
  let continuationToken: string | undefined;
  do {
    const url = withQuery(sourceCoopListUrl(query.account), {
      'list-type': '2',
      prefix: query.prefix,
      'continuation-token': continuationToken,
    });
    const xml = await getText(url, query);
    keys.push(...parseListKeys(xml));
    continuationToken = parseContinuationToken(xml);
  } while (continuationToken);
  return keys;
}

export async function fetchSourceCoopJson(account: string, objectKey: string, io: FeedIo = {}): Promise<unknown> {
  return getJson(sourceCoopObjectUrl(account, objectKey), { ...io, timeoutMs: io.timeoutMs ?? 60_000 });
}

export async function fetchSourceCoopBytes(account: string, objectKey: string, io: FeedIo = {}): Promise<Uint8Array> {
  return getBytes(sourceCoopObjectUrl(account, objectKey), {
    ...io,
    timeoutMs: io.timeoutMs ?? 120_000,
    maxBytes: io.maxBytes ?? 200_000_000,
  });
}

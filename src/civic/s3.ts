import { fill, SOURCES, withQuery } from '../catalog.js';
import { getText } from '../http.js';
import type { FeedIo } from '../types/record.js';

export interface S3ListPage {
  keys: string[];
  continuationToken?: string;
}

export interface S3ListQuery extends FeedIo {
  bucket: string;
  prefix: string;
  maxKeys?: number;
  continuationToken?: string;
  listUrl?: string;
}

function parseListKeys(xml: string): string[] {
  return [...xml.matchAll(/<Key>([^<]+)<\/Key>/g)].map((match) => match[1]!);
}

function parseContinuationToken(xml: string): string | undefined {
  return xml.match(/<NextContinuationToken>([^<]+)<\/NextContinuationToken>/)?.[1];
}

function defaultListUrl(bucket: string): string {
  return fill(SOURCES.safecastAir.list, { bucket }, false);
}

/** One ListObjectsV2 page from a public S3 bucket. */
export async function listS3ObjectPage(query: S3ListQuery): Promise<S3ListPage> {
  const url = withQuery(query.listUrl ?? defaultListUrl(query.bucket), {
    'list-type': '2',
    prefix: query.prefix,
    'max-keys': query.maxKeys ?? 1000,
    'continuation-token': query.continuationToken,
  });
  const xml = await getText(url, query);
  return {
    keys: parseListKeys(xml),
    continuationToken: parseContinuationToken(xml),
  };
}

/** All keys under a public S3 prefix. */
export async function listS3ObjectKeys(query: S3ListQuery): Promise<string[]> {
  const keys: string[] = [];
  let continuationToken = query.continuationToken;
  do {
    const page = await listS3ObjectPage({ ...query, continuationToken });
    keys.push(...page.keys);
    continuationToken = page.continuationToken;
  } while (continuationToken);
  return keys;
}

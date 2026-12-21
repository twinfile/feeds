import { inflateRawSync } from 'node:zlib';
import { FeedError } from './error.js';

const LOCAL_FILE = 0x04034b50;
const CENTRAL_FILE = 0x02014b50;
const EOCD = 0x06054b50;
const ZIP64_EOCD = 0x06064b50;
const ZIP64_LOCATOR = 0x07064b50;
const ZIP64_EXTRA = 0x0001;

function u16(buf: Buffer, offset: number): number {
  return buf.readUInt16LE(offset);
}

function u32(buf: Buffer, offset: number): number {
  return buf.readUInt32LE(offset);
}

function u64(buf: Buffer, offset: number): number {
  const value = buf.readBigUInt64LE(offset);
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) throw new FeedError('zip field is too large', 'zip');
  return Number(value);
}

function findEocd(buf: Buffer): number {
  const min = Math.max(0, buf.length - 22 - 65_535);
  for (let offset = buf.length - 22; offset >= min; offset -= 1) {
    if (u32(buf, offset) === EOCD) return offset;
  }
  throw new FeedError('not a zip file', 'zip');
}

function zip64Extra(extra: Buffer, sizes: { compressed: number; uncompressed: number; offset: number }): {
  compressed: number;
  uncompressed: number;
  offset: number;
} {
  let cursor = 0;
  while (cursor + 4 <= extra.length) {
    const id = u16(extra, cursor);
    const size = u16(extra, cursor + 2);
    const start = cursor + 4;
    if (id === ZIP64_EXTRA) {
      let field = start;
      let uncompressed = sizes.uncompressed;
      let compressed = sizes.compressed;
      let offset = sizes.offset;
      if (sizes.uncompressed === 0xffffffff) {
        uncompressed = u64(extra, field);
        field += 8;
      }
      if (sizes.compressed === 0xffffffff) {
        compressed = u64(extra, field);
        field += 8;
      }
      if (sizes.offset === 0xffffffff) offset = u64(extra, field);
      return { compressed, uncompressed, offset };
    }
    cursor = start + size;
  }
  return sizes;
}

function centralDirectory(buf: Buffer): { offset: number; entries: number } {
  const eocd = findEocd(buf);
  let entries = u16(buf, eocd + 10);
  let offset = u32(buf, eocd + 16);
  if (entries !== 0xffff && offset !== 0xffffffff) return { offset, entries };
  const locator = eocd - 20;
  if (locator < 0 || u32(buf, locator) !== ZIP64_LOCATOR) throw new FeedError('zip64 directory missing', 'zip');
  const zip64 = u64(buf, locator + 8);
  if (u32(buf, zip64) !== ZIP64_EOCD) throw new FeedError('zip64 directory missing', 'zip');
  entries = u64(buf, zip64 + 32);
  offset = u64(buf, zip64 + 48);
  return { offset, entries };
}

/** Extract zip entries as buffers. Names omitted means every file. */
export function unzipFiles(input: Buffer | Uint8Array, names?: readonly string[]): Record<string, Buffer> {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input);
  const { offset: start, entries } = centralDirectory(buf);
  const wanted = names ? new Set(names) : undefined;
  const out: Record<string, Buffer> = {};
  let cursor = start;
  for (let i = 0; i < entries; i += 1) {
    if (u32(buf, cursor) !== CENTRAL_FILE) throw new FeedError('zip central directory is corrupt', 'zip');
    const method = u16(buf, cursor + 10);
    const nameLen = u16(buf, cursor + 28);
    const extraLen = u16(buf, cursor + 30);
    const commentLen = u16(buf, cursor + 32);
    const name = buf.toString('utf8', cursor + 46, cursor + 46 + nameLen);
    const extra = buf.subarray(cursor + 46 + nameLen, cursor + 46 + nameLen + extraLen);
    const sizes = zip64Extra(extra, {
      compressed: u32(buf, cursor + 20),
      uncompressed: u32(buf, cursor + 24),
      offset: u32(buf, cursor + 42),
    });
    cursor += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith('/')) continue;
    if (wanted && !wanted.has(name)) continue;
    if (u32(buf, sizes.offset) !== LOCAL_FILE) throw new FeedError(`zip local header missing for ${name}`, 'zip');
    const data = sizes.offset + 30 + u16(buf, sizes.offset + 26) + u16(buf, sizes.offset + 28);
    const chunk = buf.subarray(data, data + sizes.compressed);
    if (method === 0) out[name] = Buffer.from(chunk);
    else if (method === 8) out[name] = inflateRawSync(chunk, { maxOutputLength: Math.max(sizes.uncompressed, 1) });
    else throw new FeedError(`unsupported zip method ${method} for ${name}`, 'zip');
  }
  return out;
}

/** First CSV file inside a zip archive. */
export function unzipCsvText(input: Buffer | Uint8Array): string {
  const files = unzipFiles(input);
  const name = Object.keys(files).find((entry) => entry.toLowerCase().endsWith('.csv'));
  if (!name) throw new FeedError('CSV missing in zip', 'zip');
  return files[name]!.toString('utf8');
}

import { FeedError } from '../error.js';

export type PbField = number | Buffer;

/** Minimal protobuf decoder: varints, 64-bit, length-delimited, and 32-bit floats. */
export function pb(buf: Buffer | Uint8Array): Map<number, PbField[]> {
  const body = Buffer.isBuffer(buf) ? buf : Buffer.from(buf);
  const out = new Map<number, PbField[]>();
  let i = 0;
  const varint = () => {
    let r = 0, m = 1, b = 0;
    do {
      if (i >= body.length) throw new FeedError('truncated protobuf', 'gtfs');
      b = body[i++]!;
      r += (b & 127) * m;
      m *= 128;
    } while (b & 128);
    return r;
  };
  while (i < body.length) {
    const tag = varint(), no = Math.floor(tag / 8), wt = tag & 7;
    let v: PbField;
    if (wt === 0) v = varint();
    else if (wt === 1) { v = body.subarray(i, i + 8); i += 8; }
    else if (wt === 2) {
      const n = varint();
      if (i + n > body.length) throw new FeedError('truncated protobuf', 'gtfs');
      v = body.subarray(i, i + n);
      i += n;
    } else if (wt === 5) { v = body.readFloatLE(i); i += 4; }
    else throw new FeedError('bad protobuf wire type ' + wt, 'gtfs');
    (out.get(no) ?? out.set(no, []).get(no)!).push(v);
  }
  return out;
}

export function pbMsg(m: Map<number, PbField[]> | undefined, n: number): Map<number, PbField[]> | undefined {
  const v = m?.get(n)?.[0];
  return Buffer.isBuffer(v) ? pb(v) : undefined;
}

export function pbStr(m: Map<number, PbField[]> | undefined, n: number): string | undefined {
  const v = m?.get(n)?.[0];
  return Buffer.isBuffer(v) ? v.toString('utf8') : undefined;
}

export function pbNum(m: Map<number, PbField[]> | undefined, n: number): number | undefined {
  const v = m?.get(n)?.[0];
  return typeof v === 'number' ? v : undefined;
}

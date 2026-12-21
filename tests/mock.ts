import type { FeedIo } from '../src/types/record.ts';

export const NOW = Date.parse('2026-12-20T18:00:00Z');

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

export function textResponse(body: string, status = 200): Response {
  return new Response(body, { status, headers: { 'content-type': 'text/plain' } });
}

export function bytesResponse(body: Buffer | Uint8Array, status = 200): Response {
  return new Response(body, { status, headers: { 'content-type': 'application/octet-stream' } });
}

export function mockIo(routes: Record<string, unknown | string | Buffer | Uint8Array | ((url: string) => unknown | string | Buffer | Uint8Array | Response)>): FeedIo {
  return {
    now: () => NOW,
    fetch: async (input) => {
      const url = String(input);
      const match = Object.keys(routes).find((key) => url.includes(key));
      if (!match) return jsonResponse({ error: url }, 404);
      const value = routes[match];
      const body = typeof value === 'function' ? value(url) : value;
      if (body instanceof Response) return body;
      if (Buffer.isBuffer(body) || body instanceof Uint8Array) return bytesResponse(body);
      if (typeof body === 'string') return textResponse(body);
      return jsonResponse(body);
    },
  };
}

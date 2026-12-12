/**
 * Strict server-side validation for the Telegram endpoint. Runs regardless
 * of frontend checks: size-capped JSON only, known fields only, trimmed,
 * length-limited, header-injection-safe.
 */
import { fail } from './responses';

export const MAX_BODY_BYTES = 10 * 1024;
export const MAX_NAME = 100;
export const MAX_MESSAGE = 2000;
/** The honeypot is a trap for bots, never a real field — cap it hard. */
export const MAX_WEBSITE = 200;

const CONTROL_RE = /[\u0000-\u001f\u007f]/;

export interface ContactInput {
  name: string;
  message: string;
  website: string; // honeypot
}

export type ParseResult =
  | { ok: true; input: ContactInput }
  | { ok: false; response: Response };

/** Read + validate the POST body. Returns a generic 400 on any problem. */
export async function parseBody(request: Request): Promise<ParseResult> {
  const bad = () => ({ ok: false, response: fail(400, 'invalid_request') }) as ParseResult;

  const declared = Number(request.headers.get('Content-Length') ?? '');
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return bad();

  // Stream the body in with a hard cap — never buffer an unbounded payload
  // (Content-Length can be absent or wrong on chunked requests).
  if (!request.body) return bad();
  let text: string;
  {
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => {});
        return bad();
      }
      chunks.push(value);
    }
    text = new TextDecoder().decode(
      chunks.reduce((acc, c) => {
        const out = new Uint8Array(acc.length + c.length);
        out.set(acc);
        out.set(c, acc.length);
        return out;
      }, new Uint8Array(0)),
    );
  }

  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return bad();
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return bad();

  const allowed = new Set(['name', 'message', 'website']);
  for (const key of Object.keys(data)) {
    if (!allowed.has(key)) return bad();
  }

  const rec = data as Record<string, unknown>;
  const str = (key: string): string | null => {
    const value = rec[key];
    if (value === undefined || value === null) return '';
    return typeof value === 'string' ? value : null;
  };

  const nameRaw = str('name');
  const messageRaw = str('message');
  const websiteRaw = str('website');
  if (nameRaw === null || messageRaw === null || websiteRaw === null) return bad();

  const name = nameRaw.trim();
  const message = messageRaw.trim();
  const website = websiteRaw.trim();

  if (name.length > MAX_NAME || CONTROL_RE.test(name)) return bad();
  if (website.length > MAX_WEBSITE) return bad();
  if (message.length === 0 || message.length > MAX_MESSAGE || message.includes('\u0000')) return bad();

  return { ok: true, input: { name, message, website } };
}

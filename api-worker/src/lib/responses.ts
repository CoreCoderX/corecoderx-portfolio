/**
 * JSON responses. Error bodies are deliberately generic: internal detail,
 * provider errors and security reasons never reach the visitor.
 */
export function json(body: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

export const ok = (extraHeaders: Record<string, string> = {}) => json({ ok: true }, 200, extraHeaders);

export const fail = (status: number, code: string, extraHeaders: Record<string, string> = {}) =>
  json({ ok: false, code }, status, extraHeaders);

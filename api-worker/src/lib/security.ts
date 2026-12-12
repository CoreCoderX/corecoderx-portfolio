import type { Env } from '../env';

/**
 * Origin allow-list + CORS + client IP.
 *
 * Only this Worker's configured frontend origins may call it from a browser.
 * The IP is read exclusively from `CF-Connecting-IP`, which the Cloudflare
 * edge sets (overwriting any client-supplied value) — visitor-supplied
 * forwarding headers are never trusted. Local `wrangler dev` does not set
 * that header, so a constant loopback identity is used there instead.
 */
export function allowedOrigins(env: Env): string[] {
  const origins: string[] = [];
  for (const raw of [env.FRONTEND_ORIGIN, env.DEVELOPMENT_ORIGIN]) {
    const origin = raw?.trim().replace(/\/+$/, '');
    if (origin) origins.push(origin);
  }
  return origins;
}

export function isAllowedOrigin(request: Request, env: Env): boolean {
  const origin = request.headers.get('Origin')?.trim().replace(/\/+$/, '');
  // Browser requests always carry Origin on cross-origin POSTs. Fail closed.
  if (!origin) return false;
  return allowedOrigins(env).includes(origin);
}

export function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin')?.trim().replace(/\/+$/, '') ?? '';
  const headers: Record<string, string> = {
    Vary: 'Origin',
  };
  if (origin && allowedOrigins(env).includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Idempotency-Key';
    headers['Access-Control-Max-Age'] = '86400';
  }
  return headers;
}

export function clientIp(request: Request): string {
  return request.headers.get('CF-Connecting-IP')?.trim() || '127.0.0.1';
}

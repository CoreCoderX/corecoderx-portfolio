import type { Env } from '../env';

/**
 * Client for the per-IP ContactLimiter Durable Object: submission counting
 * (rate limits) and idempotency records. Every call fails closed — if the
 * limiter is unavailable the submission is refused, never waved through.
 *
 * Idempotency: the frontend sends an `Idempotency-Key` header per attempt
 * and reuses it when retrying an uncertain (network/timeout) request, so a
 * retry cannot deliver twice. A record is marked done ONLY after Telegram
 * confirms acceptance; definite failures abandon the record (retry
 * allowed); ambiguous timeouts leave it pending until it expires.
 */
async function callLimiter(
  env: Env,
  ip: string,
  path: string,
  body: Record<string, string>,
): Promise<Record<string, unknown>> {
  const stub = env.LIMITER.get(env.LIMITER.idFromName(ip));
  const res = await stub.fetch(`https://limiter${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error('limiter unavailable');
  return (await res.json()) as Record<string, unknown>;
}

/** Count one submission attempt. True = within limits (already counted). */
export async function countSubmission(env: Env, ip: string): Promise<boolean> {
  const result = await callLimiter(env, ip, '/count', {});
  return result.allowed === true;
}

export type IdemBegin = 'new' | 'done' | 'pending';

export async function idemBegin(env: Env, ip: string, key: string): Promise<IdemBegin> {
  const result = await callLimiter(env, ip, '/idem/begin', { key });
  const state = result.state;
  return state === 'done' || state === 'pending' ? state : 'new';
}

export async function idemComplete(env: Env, ip: string, key: string): Promise<void> {
  await callLimiter(env, ip, '/idem/complete', { key });
}

export async function idemAbandon(env: Env, ip: string, key: string): Promise<void> {
  await callLimiter(env, ip, '/idem/abandon', { key });
}

/** Header key, sanitised. Returns null when absent/unusable. */
export function idempotencyKey(request: Request): string | null {
  const raw = request.headers.get('Idempotency-Key')?.trim() ?? '';
  if (raw.length < 8 || raw.length > 128) return null;
  return /^[A-Za-z0-9_-]+$/.test(raw) ? raw : null;
}

import type { Env } from '../env';
import { AmbiguousDeliveryError, ConfigError } from './errors';
import {
  countSubmission,
  idemAbandon,
  idemBegin,
  idemComplete,
  idempotencyKey,
} from './limiter-client';
import { fail, json, ok } from './responses';
import { clientIp, corsHeaders, isAllowedOrigin } from './security';
import { sendTelegram } from '../services/telegram';
import { parseBody } from './validation';

/**
 * Telegram submission pipeline:
 *   origin -> method -> content-type -> strict validation -> honeypot ->
 *   idempotency begin -> rate limit -> deliver -> idempotency complete.
 * Every failure is generic; success is reported only after Telegram
 * confirms acceptance.
 */
export async function handleTelegram(request: Request, env: Env): Promise<Response> {
  const cors = corsHeaders(request, env);

  if (!isAllowedOrigin(request, env)) {
    return fail(403, 'forbidden', cors);
  }
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors });
  }
  if (request.method !== 'POST') {
    return fail(405, 'method_not_allowed', { ...cors, Allow: 'POST, OPTIONS' });
  }
  const mediaType = (request.headers.get('Content-Type') ?? '').split(';')[0].trim().toLowerCase();
  if (mediaType !== 'application/json') {
    return fail(415, 'unsupported_media_type', cors);
  }

  const parsed = await parseBody(request);
  if (!parsed.ok) {
    return json({ ok: false, code: 'invalid_request' }, 400, cors);
  }
  const input = parsed.input;

  // Honeypot: the hidden `website` field is invisible to genuine users
  // (clipped off-screen, out of tab order). Pretend success, deliver
  // nothing, reveal nothing.
  if (input.website.length > 0) {
    return ok(cors);
  }

  const ip = clientIp(request);
  const key = idempotencyKey(request);
  // Every legitimate client (our frontend) sends a key; without one there
  // is no duplicate protection, so refuse rather than deliver unguarded.
  if (!key) {
    return fail(400, 'invalid_request', cors);
  }

  try {
    const state = await idemBegin(env, ip, key);
    if (state === 'done') return ok(cors); // retry of a confirmed send
    if (state === 'pending') return fail(409, 'already_processing', cors);
  } catch {
    return fail(503, 'unavailable', cors); // limiter down: fail closed
  }

  try {
    const allowed = await countSubmission(env, ip);
    if (!allowed) {
      await idemAbandon(env, ip, key).catch(() => {});
      return fail(429, 'rate_limited', { ...cors, 'Retry-After': '600' });
    }
  } catch {
    // Limiter failed after begin: abandon the pending record (best effort)
    // so a retry is not stuck behind a phantom in-flight send.
    await idemAbandon(env, ip, key).catch(() => {});
    return fail(503, 'unavailable', cors); // limiter down: fail closed
  }

  try {
    await sendTelegram(env, input);
  } catch (err) {
    const ambiguous =
      err instanceof AmbiguousDeliveryError ||
      (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError'));
    if (err instanceof ConfigError) {
      await idemAbandon(env, ip, key).catch(() => {});
      return fail(503, 'unavailable', cors);
    }
    if (!ambiguous) {
      // Definite rejection: abandon so the visitor can retry right away.
      await idemAbandon(env, ip, key).catch(() => {});
    }
    // Ambiguous (timeout): leave the record pending — never call it sent,
    // and a same-key retry is held until the pending record expires.
    return fail(502, 'delivery_failed', cors);
  }

  // Best effort: delivery is already confirmed, so a limiter write
  // failure here must not turn a real success into a reported failure.
  await idemComplete(env, ip, key).catch(() => {});
  return ok(cors);
}

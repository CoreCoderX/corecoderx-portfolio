export interface Env {
  /** Per-IP rate limiter + idempotency store (Durable Object, SQLite). */
  LIMITER: DurableObjectNamespace;

  /** Production frontend origin, e.g. https://your-domain.com (wrangler vars). */
  FRONTEND_ORIGIN?: string;
  /** Approved local-development origin (wrangler vars). */
  DEVELOPMENT_ORIGIN?: string;

  /* Secrets — set with `wrangler secret put`, never in wrangler.jsonc. */
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;

  /* Optional provider endpoint override (local mock testing only).
     Production always uses the real Telegram API URL by default. */
  TELEGRAM_API_BASE?: string;
}

export const TELEGRAM_DEFAULT_BASE = 'https://api.telegram.org';

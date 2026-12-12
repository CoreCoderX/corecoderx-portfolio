/**
 * ContactLimiter — per-IP Durable Object (SQLite storage).
 *
 * One instance per visitor IP holds, atomically (single-threaded +
 * transactionSync):
 *   - fixed-window counters enforcing 3 submissions / 10 minutes and
 *     10 / 24 hours (the only channel this Worker serves is Telegram);
 *   - temporary idempotency records scoped to IP + key.
 *
 * All writes happen inside transactions, so simultaneous requests from
 * the same IP cannot race past a limit. Expired rows are swept on write
 * and by an hourly alarm.
 */

export const SHORT_WINDOW_S = 10 * 60;
export const SHORT_LIMIT = 3;
export const LONG_WINDOW_S = 24 * 60 * 60;
export const LONG_LIMIT = 10;
/** How long a completed idempotency record suppresses re-delivery. */
export const IDEM_DONE_TTL_S = 60 * 60;
/** A pending record older than this is treated as abandoned (the original
 *  request timed out ambiguously) and may be retried. */
export const IDEM_PENDING_TTL_S = 2 * 60;

function windowStart(now: number, span: number): number {
  return Math.floor(now / span) * span;
}

export class ContactLimiter implements DurableObject {
  constructor(private readonly ctx: DurableObjectState) {
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS counters (
        key TEXT PRIMARY KEY,
        count INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
      )
    `);
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS idem (
        key TEXT PRIMARY KEY,
        state TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
      )
    `);
    // Hourly cleanup of expired counters/records.
    ctx.storage.setAlarm(Date.now() + 60 * 60 * 1000).catch(() => {});
  }

  async alarm(): Promise<void> {
    const now = Math.floor(Date.now() / 1000);
    this.ctx.storage.sql.exec('DELETE FROM counters WHERE expires_at <= ?', now);
    this.ctx.storage.sql.exec('DELETE FROM idem WHERE expires_at <= ?', now);
    await this.ctx.storage.setAlarm(Date.now() + 60 * 60 * 1000);
  }

  private sweep(now: number): void {
    this.ctx.storage.sql.exec('DELETE FROM counters WHERE expires_at <= ?', now);
    this.ctx.storage.sql.exec('DELETE FROM idem WHERE expires_at <= ?', now);
  }

  private counter(key: string): number {
    const rows = this.ctx.storage.sql
      .exec('SELECT count FROM counters WHERE key = ?', key)
      .toArray() as unknown as { count: number }[];
    return rows[0]?.count ?? 0;
  }

  private bump(key: string, expiresAt: number): void {
    this.ctx.storage.sql.exec(
      `INSERT INTO counters (key, count, expires_at) VALUES (?, 1, ?)
       ON CONFLICT(key) DO UPDATE SET count = count + 1`,
      key,
      expiresAt,
    );
  }

  /** Returns true when the submission may proceed (and counts it). */
  private countSubmission(): boolean {
    const now = Math.floor(Date.now() / 1000);
    this.sweep(now);
    const shortStart = windowStart(now, SHORT_WINDOW_S);
    const longStart = windowStart(now, LONG_WINDOW_S);
    const shortKey = `s:${shortStart}`;
    const longKey = `d:${longStart}`;
    if (this.counter(shortKey) >= SHORT_LIMIT || this.counter(longKey) >= LONG_LIMIT) {
      return false;
    }
    this.bump(shortKey, shortStart + SHORT_WINDOW_S);
    this.bump(longKey, longStart + LONG_WINDOW_S);
    return true;
  }

  private idemBegin(key: string): 'new' | 'done' | 'pending' {
    const now = Math.floor(Date.now() / 1000);
    this.sweep(now);
    const rows = this.ctx.storage.sql
      .exec('SELECT state, created_at FROM idem WHERE key = ?', key)
      .toArray() as unknown as { state: string; created_at: number }[];
    const existing = rows[0];
    if (existing) {
      if (existing.state === 'done') return 'done';
      if (now - existing.created_at <= IDEM_PENDING_TTL_S) return 'pending';
      // stale pending: previous attempt died ambiguously — allow a retry
      this.ctx.storage.sql.exec('DELETE FROM idem WHERE key = ?', key);
    }
    this.ctx.storage.sql.exec(
      'INSERT INTO idem (key, state, created_at, expires_at) VALUES (?, ?, ?, ?)',
      key,
      'pending',
      now,
      now + IDEM_PENDING_TTL_S + IDEM_DONE_TTL_S,
    );
    return 'new';
  }

  private idemComplete(key: string): void {
    const now = Math.floor(Date.now() / 1000);
    this.ctx.storage.sql.exec(
      "UPDATE idem SET state = 'done', expires_at = ? WHERE key = ?",
      now + IDEM_DONE_TTL_S,
      key,
    );
  }

  private idemAbandon(key: string): void {
    this.ctx.storage.sql.exec('DELETE FROM idem WHERE key = ?', key);
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    let body: { key?: string };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return new Response('bad request', { status: 400 });
    }
    const key = typeof body.key === 'string' ? body.key : '';

    try {
      const result = this.ctx.storage.transactionSync(() => {
        switch (url.pathname) {
          case '/count':
            return { allowed: this.countSubmission() };
          case '/idem/begin':
            return { state: this.idemBegin(key) };
          case '/idem/complete':
            this.idemComplete(key);
            return { done: true };
          case '/idem/abandon':
            this.idemAbandon(key);
            return { done: true };
          default:
            return null;
        }
      });
      if (result === null) return new Response('not found', { status: 404 });
      return Response.json(result);
    } catch {
      return new Response('limiter error', { status: 500 });
    }
  }
}

import { TELEGRAM_DEFAULT_BASE, type Env } from '../env';
import { AmbiguousDeliveryError, ConfigError } from '../lib/errors';
import type { ContactInput } from '../lib/validation';

const TIMEOUT_MS = 8000;

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Deliver to the owner's private Telegram chat via the Bot API.
 * Token and chat id live only in Worker secrets. User content is
 * HTML-escaped before formatting so visitors cannot inject markup.
 * Resolves only when Telegram confirms; rejects otherwise (including
 * timeout — acceptance is then ambiguous, never reported as success).
 */
export async function sendTelegram(env: Env, input: ContactInput): Promise<void> {
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) {
    throw new ConfigError('telegram not configured');
  }

  const lines = ['<b>New portfolio message</b>'];
  if (input.name) lines.push(`<b>Name:</b> ${escapeHtml(input.name)}`);
  lines.push('', escapeHtml(input.message));
  const text = lines.join('\n');

  const base = (env.TELEGRAM_API_BASE?.trim() || TELEGRAM_DEFAULT_BASE).replace(/\/+$/, '');
  let res: Response;
  try {
    res = await fetch(`${base}/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    // Network throw / timeout: Telegram may have delivered it — ambiguous.
    throw new AmbiguousDeliveryError('telegram request failed ambiguously');
  }

  if (!res.ok) throw new Error(`telegram rejected: ${res.status}`);
  const body = (await res.json().catch(() => null)) as { ok?: boolean } | null;
  if (body?.ok === true) return;
  if (body && body.ok === false) throw new Error('telegram rejected');
  // 2xx with an unreadable confirmation: treat as ambiguous, never success.
  throw new AmbiguousDeliveryError('telegram confirmation unreadable');
}

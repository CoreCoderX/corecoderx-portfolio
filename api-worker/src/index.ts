import type { Env } from './env';
import { fail } from './lib/responses';
import { corsHeaders } from './lib/security';
import { handleTelegram } from './lib/pipeline';

export { ContactLimiter } from './durable-objects/contact-limiter';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);

    if (url.pathname === '/contact/telegram') return handleTelegram(request, env);

    // Only the Telegram contact endpoint exists — email is a frontend
    // mailto: draft with no backend delivery.
    return fail(404, 'not_found', cors);
  },
};

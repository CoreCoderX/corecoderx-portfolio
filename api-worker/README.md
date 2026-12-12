# Portfolio contact backend — Telegram via Cloudflare Worker (email is mailto:)

The Contact section has two pages with deliberately different mechanics:

- **Email page — no backend.** “Open Email App” composes a `mailto:` draft
  (recipient from `VITE_CONTACT_EMAIL`, subject + message from the form,
  properly percent-encoded, newlines preserved) in the visitor’s own email
  app. The visitor reviews and sends it themselves. The portfolio never
  claims an email was delivered — there is no sent state on this page.
  This replaced the earlier Resend integration, which needed a verified
  sending domain. There is no email service, sender, or recipient secret
  anywhere in this project anymore.
- **Telegram page — real delivery.** Messages go to your private Telegram
  chat via the Telegram Bot API, through this Worker, protected by the
  shared anti-spam layer below. Success is shown only after Telegram
  confirms acceptance.

Shared Worker protections: strict server-side validation (10 KB streaming
body cap, field allow-list, length limits), a hidden honeypot field,
a required `Idempotency-Key` header (reused on uncertain-network retries
so a retry cannot deliver twice), and a per-IP Durable Object (SQLite)
enforcing **3 submissions / 10 minutes and 10 / 24 hours**. CORS allows
only `FRONTEND_ORIGIN` + `DEVELOPMENT_ORIGIN`. Failures are generic and
fail closed; visitor input is preserved for retry.

The Worker exposes exactly one endpoint: `POST /contact/telegram`.
`/contact/email` intentionally does not exist (404).

The frontend stays on Vercel. This Worker deploys independently.

## Accounts & credentials you need

| Service | What you need | Where it lives |
| --- | --- | --- |
| Cloudflare | Free account; `wrangler login` | Deploy target |
| Telegram | Bot token (BotFather), your private chat ID | Worker secrets |
| Vercel | `VITE_CONTACT_EMAIL`, `VITE_CONTACT_API_URL`, `VITE_CLOUDFLARE_ANALYTICS_TOKEN` | Vercel env vars (all public) |

No domain or email-provider account is needed for the Email page.

## Telegram setup

1. Message **@BotFather** → `/newbot` → name + username → copy the token.
2. Open a private chat with your new bot and send it any message (required before it can message you).
3. Get your chat ID: open `https://api.telegram.org/bot<TOKEN>/getUpdates` in a browser and read `result[].message.chat.id` — or message @userinfobot. Use that numeric ID.

## Configure the Worker

Edit `wrangler.jsonc` → `vars`:

```jsonc
"FRONTEND_ORIGIN": "https://your-domain.com",   // your real production domain
"DEVELOPMENT_ORIGIN": "http://localhost:5173"   // local Vite dev
```

Set secrets (run inside `api-worker/`):

```bash
npx wrangler secret put TELEGRAM_BOT_TOKEN
npx wrangler secret put TELEGRAM_CHAT_ID
```

## Run locally

```bash
cd api-worker
npm install
cp .dev.vars.example .dev.vars   # fill with TEST credentials
npm run dev                      # wrangler dev on http://localhost:8787
```

In another terminal, run the frontend with the API pointed at the Worker:

```bash
# portfolio root — .env.local (git-ignored)
VITE_CONTACT_API_URL=http://localhost:8787
VITE_CONTACT_EMAIL=you@example.com
npm run dev
```

Smoke test (the `Idempotency-Key` header is required):

```bash
curl -i -X POST http://localhost:8787/contact/telegram \
  -H 'Content-Type: application/json' \
  -H 'Origin: http://localhost:5173' \
  -H 'Idempotency-Key: smoke-test-1' \
  -d '{"name":"Test","message":"Hello from local test"}'
```

Verify: the message arrives in Telegram; re-sending the same key returns
200 without a second message; a 4th submission within 10 minutes returns
`429 rate_limited`; a filled `website` honeypot returns 200 but delivers
nothing; bad Origin → 403; malformed/oversized JSON → 400; missing key → 400.

> Local-dev note: `wrangler dev` does not set `CF-Connecting-IP` like the
> real edge, so the Worker uses a loopback identity locally. For
> deterministic local rate-limit tests send `-H 'CF-Connecting-IP: 203.0.113.7'`.

## Deploy the Worker

```bash
cd api-worker
npm run deploy        # wrangler deploy — Durable Object migration v1 applies automatically
```

Wrangler prints `https://portfolio-contact-api.<your-subdomain>.workers.dev`.
Test the Telegram endpoint against that URL with the curl above (production Origin).

Optional custom domain: Cloudflare dashboard → Workers & Pages → this Worker →
Settings → Domains & Routes → add `api.your-domain.com`. The default
`workers.dev` URL also keeps working.

## Point the frontend (Vercel)

Vercel → Project → Settings → Environment Variables (Production):

```
VITE_CONTACT_EMAIL=you@example.com
VITE_CONTACT_API_URL=https://portfolio-contact-api.<your-subdomain>.workers.dev
VITE_CLOUDFLARE_ANALYTICS_TOKEN=<token from Cloudflare Web Analytics>
```

Redeploy. The Email page works even if `VITE_CONTACT_API_URL` is unset
(falls back to the address in `src/data/profile.ts`); the Telegram page
shows a generic retry error until the Worker URL is configured — it never
fakes success.

## How the mailto: page works (and its limits)

- Clicking **Open Email App** sets `window.location.href` to
  `mailto:<VITE_CONTACT_EMAIL>?subject=…&body=…` with
  `encodeURIComponent` encoding (spaces `%20`, newlines `%0A`).
- The visitor’s email app opens with the draft; they press send there.
  Delivery cannot be confirmed by the portfolio — no success state exists
  on this page, and the form keeps its contents so the draft can be edited
  and reopened. A short guard prevents double-taps from opening two drafts.
- Limits: some browsers/mail clients truncate very long `mailto:` URLs
  (the form caps the message at 2,000 characters), and clients without a
  configured mail app may do nothing visible. The Telegram page remains
  the one-tap delivery path.
- `VITE_CONTACT_EMAIL` is public configuration (the address appears in the
  draft), never a secret.

## Cloudflare Web Analytics (Vercel-hosted site)

1. Cloudflare dashboard → **Analytics & Logs → Web Analytics** → Add a site
   (manual add works even if the domain isn’t on Cloudflare DNS).
2. Copy the site token into Vercel as `VITE_CLOUDFLARE_ANALYTICS_TOKEN` and redeploy.
   `App.tsx` injects the official `beacon.min.js` only when the token is present.
3. Verify: visit production, then check the Web Analytics dashboard for
   visits/page views within a few minutes. No cookies, no fingerprinting.

Not active until the token is configured and events appear in the dashboard.

## Free-tier awareness

- **Cloudflare Workers Free**: 100k requests/day; Durable Objects have
  smaller free allowances — one tiny DO instance per visitor IP with a few
  indexed row writes per submission and hourly cleanup stays far inside
  normal portfolio traffic. If limits were ever hit, the Worker fails
  closed (generic 503).
- **Telegram Bot API**: effectively free for this use (~30 msg/s per bot).
- **Email**: no provider quota — drafts are composed locally on the
  visitor’s device.
- Provider timeouts (8 s) are ambiguous: not reported sent, idempotency
  record held briefly, same-key retry held until it expires.

## Security checklist

- Secrets only via `wrangler secret put` / `.dev.vars` (git-ignored);
  `.env.example` has no real values; all `VITE_*` values are public by design.
- Chat ID is fixed server-side — the API cannot be used as a Telegram proxy.
- Exact-field JSON validation, streaming 10 KB cap, control characters rejected.
- User content is HTML-escaped before Telegram `parse_mode: HTML` formatting.
- Generic error bodies — no internal detail or IP/submission leakage.
- `npm run typecheck` must pass before deploy.

## Note on the former email backend

Email delivery used to run here via Resend; it now happens entirely in the
browser via `mailto:` (see above), so this Worker serves Telegram only. If
you set Resend secrets on the Worker during that earlier setup, delete them
with `npx wrangler secret delete <NAME>` — they are no longer read.

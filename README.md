<div align="center">

<img src="public/assets/logo.png" alt="CoreCoderX logo" width="120"/>

# CoreCoderX

### Sivaprakash J — Portfolio

**Anand Institute of Higher Technology (AIHT) - An Autonomous Institute**
**Kazhipattur, Chennai**

---

*A graphite, monochrome portfolio built as a sequence of small physical
metaphors — a shard field that flows behind the first three sections, a
first-person ribbon journey through a buffer stop, a semicircular expertise
dial, groove-by-groove swipeable certificates, a tear-off education ticket,
a glass-shaded sprite that watches the contact form, and a two-plate pine
skyline footer reveal. Every interaction is driven by one design system and
one consistency rule: **one gesture = one step, everywhere.***

[![React](https://img.shields.io/badge/React-19.3-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.4-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?logo=three.js&logoColor=white)](https://threejs.org/)
[![License: Unlicensed](https://img.shields.io/badge/License-Unlicensed-red.svg)](#license)

</div>

---

<div align="center">

### Scope of this repository

| Component | Where it lives | Role |
|---|---|---|
| **Portfolio app** | `src/`, `index.html`, `public/` | The site itself — hero, about, education, journey + expertise dial, projects, certifications, contact, footer |
| **Loading experience** | inline shell in `index.html`, `src/lib/loader.ts` | Instant-paint shard-assembly loader gated on real first frames, then a ticket-split reveal |
| **Contact backend** | `api-worker/` | A single-endpoint Cloudflare Worker that delivers the Telegram contact page to a private Telegram chat (the Email page is `mailto:` — no backend) |

This repository contains the **entire deployed site**. The frontend deploys
to Vercel; the Worker deploys independently to Cloudflare. There is no
database and no other service.

</div>

---

## Features

- **Instant loading screen** — an inline shell that paints before any JS
  downloads, then exits only once the hero's WebGPU/3D layers have rendered
  real first frames. Ticket-split exit into the hero intro.
- **Hero** — WebGPU glass-shard field, a draggable physics badge
  (drag / throw / flip), and a spring-physics TechText wordmark.
- **About** — editorial copy with scroll-triggered reveals and a resume
  folder whose reader shows PDF on desktop and a readable image view on
  touch devices.
- **Education** — tear-off tickets with a direction-aware peel: pull down
  or sideways to tear (from the side you grabbed), swipe up to scroll.
- **Journey + Expertise** — a first-person ribbon ride through chapter
  rings to a buffer stop, resolving into a semicircular discipline dial
  with detent snapping, hysteresis, and finger-quantised touch paging.
- **Projects** — a scroll-scrubbed card stack with depth, dimming, and idle
  breeze; reduced-motion gets a plain stacked list.
- **Certifications** — tri-panel strip where one flick or swipe pages
  exactly one card, plus a fullscreen certificate viewer.
- **Contact** — ticket panel split by a `+` perforation. The matte cobalt
  sprite blinks per keystroke and watches the focused field on mobile;
  the form pages between Email (`mailto:` draft in the visitor’s own mail
  app) and Telegram (delivered via the Worker below).
- **Footer** — a half-screen parallax reveal: two pine-skyline plates with
  the giant wordmark between them.
- **Everywhere** — light/dark theming (persisted), fullscreen toggle,
  `prefers-reduced-motion` support, and momentum-proof paging
  (one gesture = one step, settled on a detent every time).

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19.3, TypeScript 7.0, Vite 8.4 |
| Styling | Tailwind CSS 4.3, CSS custom properties |
| 3D / GPU | Three.js 0.187 (journey scene, badge), WebGPU via `vgpu` 0.3 (shard field), raw WebGL (sprite shader) |
| Motion | Canvas wordmark physics (TechText), scroll-scrubbed transforms, IntersectionObserver reveals |
| Backend | Cloudflare Workers (single endpoint, Durable Object rate limiting) |
| Deployment | Vercel (frontend), Cloudflare (Worker) |
| Tooling | oxlint, `tsc` strict build |

## Quick Start

**Prerequisites:** Node.js 20.19+ (or 22.12+) and npm 10+ — matching Vite 8’s engine requirements.

```bash
npm ci
npm run dev        # http://localhost:5173
```

## Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run lint` | Run oxlint |
| `npm run preview` | Serve the production build locally |

## Project Structure

```text
.
├── index.html                 # Inline loading screen + app entry
├── public/assets/             # Certificates, resume, icons, footer plates
├── api-worker/                # Cloudflare Worker (Telegram contact endpoint)
└── src/
    ├── App.tsx                # Shell: shared shard backdrop, lazy sections
    ├── components/
    │   ├── sections/          # Hero, About, Education, Journey, Projects,
    │   │                      # Certifications, Contact, Footer, Expertise
    │   ├── reactbits/         # AeroShards, Lanyard, TechText
    │   ├── journey/           # Three.js ribbon scene
    │   ├── expertise/         # Semicircular dial (SVG)
    │   ├── certifications/    # Tri-panel strip
    │   ├── education/         # Tear-off ticket
    │   ├── contact/           # Sprite (WebGL), contact form
    │   ├── about/             # Resume folder + reader
    │   ├── projects/          # Project card
    │   └── layout/            # Navbar
    ├── data/                  # Profile, journey, expertise, projects, certs
    ├── context/               # Theme provider
    ├── hooks/                 # Breakpoints, motion preference, swipe guards
    └── lib/                   # Loader hand-off, immersive helpers
```

Below-the-fold sections are code-split and prefetched during idle time,
with skeleton fallbacks sized to each section (no layout shift on swap).

## Deployment

### Vercel (frontend)

1. Push this repository to GitHub and import it in Vercel.
2. Framework preset **Vite** — build command `npm run build`, output
   directory `dist` (both are Vite defaults; no extra configuration).
3. Optionally add the environment variables below, then deploy.

### Cloudflare Worker (contact backend)

Deploys independently of the frontend:

```bash
cd api-worker
npm install
npx wrangler login
# set FRONTEND_ORIGIN / DEVELOPMENT_ORIGIN in wrangler.jsonc
npx wrangler secret put TELEGRAM_BOT_TOKEN
npx wrangler secret put TELEGRAM_CHAT_ID
npx wrangler deploy
```

Then set `VITE_CONTACT_API_URL` in Vercel to the deployed Worker URL and
redeploy. Full setup — bot creation, chat ID, rate limits, and security
model — is documented in [`api-worker/README.md`](api-worker/README.md).

## Environment Variables

All frontend variables are optional; the site works with none of them set.
Copy the names from [`.env.example`](.env.example) into Vercel →
Settings → Environment Variables (every `VITE_*` value is public by design,
as it ships in the browser bundle).

| Variable | Purpose |
|---|---|
| `VITE_CONTACT_EMAIL` | Recipient prefilled in the Email page’s `mailto:` draft (falls back to the profile email) |
| `VITE_CONTACT_API_URL` | Base URL of the deployed contact Worker (Telegram page only) |
| `VITE_CLOUDFLARE_ANALYTICS_TOKEN` | Cloudflare Web Analytics token; empty disables analytics |

Worker secrets (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`) live only in
Cloudflare — never in Vercel or in this repository.

## Performance & Accessibility

- First paint is the inline loader (no waiting on the bundle); heavy
  canvases mount behind it and report real first frames before the reveal.
- Below-the-fold sections are code-split, idle-prefetched, and rendered
  only when visible; skeleton fallbacks match final section heights.
- Pixel ratios are capped per device class, and parallax is applied by
  direct DOM transforms (no re-renders on scroll).
- The loader exposes `role="progressbar"`, celebrates reduced-motion
  preferences everywhere, and can never trap the page (failsafe timers).
- Gesture handling is consistent across mouse, trackpad, and touch:
  quantized steps, detent settling, and momentum-tail suppression.

## Browser Notes

- **WebGPU/WebGL are optional** — shard fields and the sprite hide or fall
  back cleanly where unavailable; content and layout are unaffected.
- **AeroShards render on desktop only** by design.
- **Fullscreen** button appears only where the Fullscreen API exists
  (hidden on iPhone Safari).
- **Resume reader** defaults to the image view on touch devices (mobile
  browsers won’t render PDF in an iframe); PDF is one tap away.

## Acknowledgements

- [React Bits](https://reactbits.dev/) — AeroShards, Lanyard, and TechText foundations
- [Three.js](https://threejs.org/) — journey scene and badge simulation
- [vgpu](https://www.npmjs.com/package/vgpu) — WebGPU rendering layer for the shard field
- The React, TypeScript, Vite, and Tailwind CSS teams

## License

Private — no licence has been selected and no `LICENSE` file is included,
so the source is not currently redistributable. Third-party dependencies
keep their own licences.

<div align="center">

---

**CoreCoderX** · Designed & developed by Sivaprakash J

[GitHub](https://github.com/CoreCoderX) · [LinkedIn](https://www.linkedin.com/in/sivaprakash-dev/) · sivaprakash.profile@gmail.com

</div>

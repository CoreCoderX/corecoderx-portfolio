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

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?logo=three.js&logoColor=white)](https://threejs.org/)
[![License: Unlicensed](https://img.shields.io/badge/License-Unlicensed-red.svg)](#14-license)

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

## Table of Contents

1. [Project at a Glance](#1-project-at-a-glance)
2. [Sections](#2-sections)
3. [Repository Layout](#3-repository-layout)
4. [Author and Project Context](#4-author-and-project-context)
5. [Design System](#5-design-system)
6. [Experience Architecture](#6-experience-architecture)
7. [Technical Background](#7-technical-background)
8. [Installation and Build](#8-installation-and-build)
9. [Deployment](#9-deployment)
10. [Configuration](#10-configuration)
11. [Contact](#11-contact)
12. [Limitations](#12-limitations)
13. [Acknowledgements](#13-acknowledgements)
14. [License](#14-license)

---

## 1. Project at a Glance

Most portfolios are a heading, three cards, and a contact form. This one is
built around a stricter idea: **every section is a physical object with its
own gesture grammar, but the rules never change between them.** One swipe is
one step — never zero, never three — whether that's a certificate card, a
contact-form page, or a detent on the expertise dial. Momentum is treated as
an adversary everywhere: trackpad inertia tails, touch flings, and wheel
overshoot are all measured, clamped, and settled onto detents instead of
being allowed to skip.

What it does:

- **Opens instantly** — an inline loading screen (no bundle wait) hands off
  to React only after the hero's WebGPU shard field and 3D badge have
  actually rendered their first frames.
- **Hero** — a WebGPU glass-shard field and an interactive physics badge
  (drag, throw, flip) beside a spring-physics TechText wordmark.
- **About** — left-aligned editorial copy, a facts grid, and a resume folder
  whose sheet peeks out and opens a full reader (PDF on desktop, image on
  touch devices, since mobile browsers won't render PDF in an iframe).
- **Education** — tear-off tickets with a perforated seam: grab the stub and
  pull — down or sideways on touch, mouse-drag on desktop — and it peels
  from the side you grabbed, then drops away. Swipe up on the stub and the
  page scrolls normally instead.
- **Journey + Expertise** — a first-person ride along a graphite ribbon
  through five chapter rings and a buffer stop, resolving into a
  semicircular discipline dial with detent snapping, hysteresis, and a
  touch pager (one swipe = one detent), plus original-colour brand icons.
- **Projects** — a scroll-scrubbed card stack that rises, settles, and buries
  with real depth.
- **Certifications** — a tri-panel strip where one trackpad flick or swipe
  pages exactly one card, with a fullscreen viewer.
- **Contact** — a ticket-style panel split by a `+` perforation; a matte
  cobalt sprite blinks per keystroke and watches the focused field on
  mobile, while the form pages between Email (`mailto:`) and Telegram
  (real delivery via the Worker in `api-worker/`).
- **Footer** — a half-screen parallax reveal: two pine-skyline plates with
  the giant CoreCoderX wordmark between them, floating `+` marks, and a
  right-aligned built-with credit.

> **The gesture is never left to momentum.** Every pager in the site —
> certificates, contact form, expertise dial — quantises input into single
> steps and settles on a detent, so fast, slow, and accidental scrolls all
> land in the same place.

---

## 2. Sections

| # | Section | Signature interaction |
|---|---|---|
| 01 | **Hero** | WebGPU shard field + draggable 3D lanyard badge; TechText name with metrics intro |
| 02 | **About Me** | Editorial paragraphs, facts grid, resume folder with full reader (PDF/JPG) |
| 03 | **Education** | Tear-off ticket stubs — direction-aware peel (down/sideways tears, up scrolls) |
| 04 | **The Journey** | First-person ribbon ride (2023 → Present) through chapter rings to a buffer stop |
| 05 | **Expertise** | Semicircular dial; detent snapping, hysteresis, touch paging, brand-colour icons |
| 06 | **Projects** | Scroll-scrubbed stacking cards with depth, dimming, and idle breeze |
| 07 | **Certifications** | Tri-panel strip; one flick/swipe = one card; fullscreen sheet viewer |
| 08 | **Contact** | Ticket panel with `+` break line; sprite blinks on typing, watches the focused field (mobile); Email/Telegram pager |
| 09 | **Footer** | Half-screen parallax reveal — giant wordmark between two pine plates |

---

## 3. Repository Layout

```text
corecoderx-portfolio/
|-- index.html                  <- Inline loading screen + entry (paints pre-bundle)
|-- package.json                <- Scripts: dev / build / lint / preview
|-- vite.config.ts
|-- .env.example                <- Every variable, documented (all optional)
|
|-- public/
|   |-- assets/                 <- ID card art, certificate images, resume, expertise icons
|   |   |-- parallax/           <- Footer plates (layer1_front, layer2_back)
|   |   `-- expertise/          <- Brand SVG icons (original colours)
|   |-- favicon.png, manifest.webmanifest, pwa icons
|
|-- api-worker/                 <- Cloudflare Worker (Telegram contact delivery)
|   |-- wrangler.jsonc          <- Origins + deploy config
|   |-- .dev.vars.example       <- Secret names for local dev
|   `-- src/                    <- POST /contact/telegram only
|
`-- src/
    |-- main.tsx                <- React root
    |-- App.tsx                 <- Shell: shared shard backdrop, lazy sections, loader gate
    |-- index.css               <- Design tokens, stage heights, contact notches
    |
    |-- components/
    |   |-- sections/           <- Hero, About, Education, Journey, Projects,
    |   |                         Certifications, Contact, Footer, ExpertiseStage
    |   |-- reactbits/          <- AeroShards (WebGPU), Lanyard (Three.js), TechText
    |   |-- journey/            <- JourneyScene (Three.js ribbon ride), CircularText
    |   |-- expertise/          <- ExpertiseWheel (SVG semicircle dial)
    |   |-- certifications/     <- CertTriPanel (one-flick-one-card strip)
    |   |-- education/          <- TearTicket (direction-aware peel)
    |   |-- contact/            <- CobaltSprite (WebGL sprite), ContactForm (pager)
    |   |-- about/              <- ResumeFolder + reader
    |   |-- projects/           <- ProjectCard
    |   |-- layout/             <- Navbar (brand, socials, theme + fullscreen toggles)
    |   `-- icons/              <- SocialIcon
    |
    |-- data/                   <- profile, about, journey, expertise, projects, certs
    |-- context/                <- ThemeProvider (light/dark, persisted)
    |-- hooks/                  <- useIsDesktop, usePrefersReducedMotion, swipe guards
    |-- lib/                    <- loader hand-off, immersive mirroring
    `-- utils/                  <- download helpers, resume image
```

Below-the-fold sections (`JourneyTimeline`, `ProjectsSection`,
`CertificationsSection`, `ContactSection`, `FooterSection`) are code-split
with `React.lazy` and sized skeleton fallbacks; their chunks prefetch during
idle time after the loader lifts.

---

## 4. Author and Project Context

| Field | Value |
|---|---|
| **Author** | Sivaprakash J |
| **GitHub** | [CoreCoderX](https://github.com/CoreCoderX) |
| **College** | Anand Institute of Higher Technology (AIHT) - An Autonomous Institute |
| **Location** | Kazhipattur, Chennai |
| **Degree** | B.E. Computer Science & Engineering |
| **Academic Year** | 2023 - 2027 |

---

## 5. Design System

One palette, used everywhere — no exceptions sneaking in through components:

| Token | Value | Used for |
|---|---|---|
| Graphite ink | `#3f3f46` | Headings, primary actions, dark-mode surfaces |
| Graphite muted | `#71717a` | Body text, secondary labels, shard accent |
| Paper | `#ffffff` | Light background |
| Ink black | `#09090b` | Dark background |

- **Type:** Space Grotesk (display), Inter (body), JetBrains Mono (labels)
- **Motifs:** the `+` mark (shard field, ticket perforations, loader grid),
  ticket notches and tear seams, mono micro-labels in the TechText style
- **Modes:** full light/dark parity (persisted), `prefers-reduced-motion`
  respected across loaders, reveals, and 3D scenes
- **Stages:** pinned scroll stages measure against a stable viewport unit
  so mobile browser bars never change scroll sensitivity mid-gesture

---

## 6. Experience Architecture

```text
index.html (inline loader paints instantly)
    |
    v
React mounts -> AeroShards + Lanyard warm up behind the loader
    |            (sequential: badge after shards' first frame)
    v
both first frames + fonts/images ready
    |
    v
loader counter completes -> ticket-split exit, hero intro plays
    |
    v
idle: lazy section chunks prefetch; skeletons cover any gap
```

**Consistency rules (the short version):**

- One gesture = one step on every pager (certificates, contact form, dial).
- Momentum tails never page twice; detents snap and settle on scroll-stop.
- Scroll progress uses stable stage heights, so device chrome showing or
  hiding never changes sensitivity mid-gesture.
- Heavy canvases only render when their section is actually on screen.

---

## 7. Technical Background

- **AeroShards** — a WebGPU (`vgpu`) glass-shard renderer with instanced
  prisms, depth-of-field layer passes, bloom, and cursor interaction. One
  shared fixed instance now backs Hero → About → Education so shards flow
  across their boundaries; it does not mount below desktop, and any WebGPU
  failure hides it cleanly.
- **Lanyard badge** — a Three.js verlet-rope simulation (card body, joints,
  impulses) with metallic graphite finish; pixel ratio capped per device
  class (1.5× mobile / 2× desktop).
- **JourneyScene** — a Three.js Catmull-Rom ribbon with a spring-damper
  first-person camera (banking, speed FOV), torus chapter gates with circular
  text textures, particles, and a modelled buffer stop with signal lamps.
- **CobaltSprite** — a single-fragment-shader, ray-traced glass capsule
  (refraction, frosted lower half, seam lip, pill eyes) rendered in WebGL;
  matte (gloss 0), blinks on interaction, gaze follows cursor/touch and the
  focused form field on mobile.
- **TechText** — canvas wordmark with dashed vector outlines, spring letter
  physics, hover area/letter reveals, and metrics/type/assemble intros,
  gated on visibility so headings animate when reached, not at page load.

---

## 8. Installation and Build

### Prerequisites

| Requirement | Notes |
|---|---|
| **Node.js** | 20 or later |
| **npm** | 10 or later |

### Install and build

```powershell
npm ci
npm run dev        # http://localhost:5173
npm run build      # type-check + production bundle to dist/
npm run preview    # serve the production build locally
```

### Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | `tsc -b && vite build` |
| `npm run lint` | oxlint |
| `npm run preview` | Preview the production build |

---

## 9. Deployment

### Vercel (frontend)

1. Push this repository to GitHub and import it in Vercel.
2. Framework preset: **Vite** (auto-detected). Root directory is this
   folder — it contains `package.json` and `vite.config.ts`.
3. Build command `npm run build`, output directory `dist` (Vite defaults).
4. Optionally set the environment variables in [Configuration](#10-configuration),
   then redeploy. Everything works with none of them set.

### Cloudflare Worker (contact backend)

The frontend stays on Vercel; the Worker deploys independently:

```powershell
cd api-worker
npm install
npx wrangler login
# set FRONTEND_ORIGIN / DEVELOPMENT_ORIGIN in wrangler.jsonc "vars"
npx wrangler secret put TELEGRAM_BOT_TOKEN
npx wrangler secret put TELEGRAM_CHAT_ID
npx wrangler deploy
```

Then set `VITE_CONTACT_API_URL` in Vercel to the deployed Worker URL and
redeploy. Full setup (bot creation, chat ID, limits) is in
[`api-worker/README.md`](api-worker/README.md).

---

## 10. Configuration

All variables are optional; the site is fully functional with none set.
Templates live in [`.env.example`](.env.example) — copy the names into
Vercel Project → Settings → Environment Variables (all `VITE_*` values are
public by design, since they ship in the browser bundle).

| Variable | Required | Purpose |
|---|---|---|
| `VITE_CONTACT_EMAIL` | No | Recipient prefilled in the Email page’s `mailto:` draft (falls back to the profile email) |
| `VITE_CONTACT_API_URL` | For Telegram page | Base URL of the deployed contact Worker (no trailing slash) |
| `VITE_CLOUDFLARE_ANALYTICS_TOKEN` | No | Cloudflare Web Analytics beacon token; empty disables analytics |

Worker-side values (`FRONTEND_ORIGIN`, `DEVELOPMENT_ORIGIN`,
`TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`) live in Cloudflare, not Vercel —
see `api-worker/README.md`.

---

## 11. Contact

- **Email:** sivaprakash.profile@gmail.com
- **GitHub:** [CoreCoderX](https://github.com/CoreCoderX)
- **LinkedIn:** [sivaprakash-dev](https://www.linkedin.com/in/sivaprakash-dev/)
- **Location:** Chennai, India

---

## 12. Limitations

Stated plainly, in the same spirit as the rest of the system:

- **WebGPU/WebGL are optional.** Where they are unavailable, shard fields
  and the sprite hide/fall back — layout and content are unaffected.
- **AeroShards does not mount on mobile** (below 1024px) by design; the
  shard background is a desktop treatment.
- **Fullscreen button** appears only where the Fullscreen API exists
  (hidden on iPhone Safari, which doesn’t expose it).
- **Resume reader** defaults to the JPG image on touch devices because
  mobile browsers won’t render PDF in an iframe; the PDF remains one tap away.
- **Bundle size** is dominated by the 3D/WebGPU hero stack — mitigated by
  code-splitting below-the-fold sections, idle prefetch, sized skeletons,
  and the first-frame-gated loader, but it is still a showcase-heavy build.

---

## 13. Acknowledgements

- **[React Bits](https://reactbits.dev/)** — AeroShards, Lanyard, and TechText
  component foundations, adapted into this portfolio’s graphite system.
- **[Three.js](https://threejs.org/)** — the Journey ribbon scene and the
  lanyard badge simulation.
- **[vgpu](https://www.npmjs.com/package/vgpu)** — the WebGPU rendering layer
  behind the shard field.
- **Anand Institute of Higher Technology (AIHT)**, Kazhipattur — institution
  and community.
- The maintainers of React, TypeScript, Vite, and Tailwind CSS.

---

## 14. License

**No licence has been selected.** `package.json` is marked
`"private": true`, so the code is **not** currently redistributable and no
`LICENSE` file exists in this repository.

Choose a licence before publishing. Until then, treat the source as private.

Third-party dependencies keep their own licences regardless of what is
chosen here.

<div align="center">

---

*CoreCoderX - Sivaprakash J*
*Computer Science Undergraduate & Software Developer - AIHT, Chennai*

[github.com/CoreCoderX](https://github.com/CoreCoderX) · [LinkedIn](https://www.linkedin.com/in/sivaprakash-dev/)

</div>

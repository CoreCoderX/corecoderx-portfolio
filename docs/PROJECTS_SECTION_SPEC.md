# Projects — Discrete Scroll Stack Section

Drop-in, scroll-driven card stack for the CoreCoderX portfolio — the title and
first card ride in together, the title leaves, then cards stack one by one at
discrete scroll stops. Built to the existing **Graphite** design system — no
new colors were introduced.

## Files

| File | Purpose |
|---|---|
| `src/components/sections/ProjectsSection.tsx` | Section shell: scroll track, title choreography, scrub-stacked cards |
| `src/components/projects/ProjectCard.tsx` | Card face: mono ruler row (`01 —— + ——————` + GitHub pill), display title, body, tech pills, ghost watermark, plus markers |
| `src/data/projects.ts` | Project content (`PROJECTS`, `Project`) — the only file to edit for copy/links |

Wired in `src/App.tsx` after `<JourneyTimeline />`.

## How it works

- **Scroll track:** `h-[380vh]`. A `sticky` full-viewport stage maps scroll to
  `progress ∈ [0,1]` (same mapping as `JourneyTimeline`).
- **Joint entrance (the key feel):** as the stage slides into the viewport
  (approach, driven by `tin = clamp01((innerH − trackTop)/(innerH·0.7))`), the
  **centered** `SectionHeading` ("Projects", TechText wordmark) **and the first
  card** rise in together — no title-only scene, no dead gap after the dial.
  The queue of upcoming cards waits below, each peeking as a real (opaque) card
  edge under the one above it (reactbits scroll-stack behaviour).
- **Title exit:** `[0.01, 0.09]` — the title flies all the way up and out
  (−135vh) while the stack stays put. There is no title-hold phase and no
  "scroll to stack" hint (both explicitly unwanted).
- **Continuous scrubbed stacking:** card *i* (i≥1) rises over its window
  `0.11 + 0.23·(i−1)` → +0.23, smoothstep-eased and lightly exponentially
  smoothed (`SMOOTH` 9/s) — **no binary pops**. Windows are adjacent, so each
  next card starts rising just as the previous settles. Before its window, a
  card parks just below the tallest card's bottom edge (`entryBase = maxH +
  peek`, queue stagger 7.5vh) so the next card is **always visible before it
  stacks**. The queue closes ranks as cards ahead land.
- **Deck look:** buried cards fan upward (`STACK_DROP` 19px per level, depth =
  Σ of later cards' smoothed entrances — continuous), shrink (`0.055`/level,
  floor `0.78`), dim (`0.2`/level), settle at loose-pile tilts (±0.6°), enter
  at ±2.2°. Cards are always fully opaque (the peek must read as a real card).
- **Idle motion:** layered-sine breeze on settled cards + eased pointer
  parallax (desktop only) — same vocabulary as Lanyard/JourneyScene.
- **Reduced motion:** static vertical card list, plain heading.

## Design-system compliance

- Colors only from `GRAPHITE_COLORS` + zinc ramp + white/`#09090b` + opacity
  derivatives. No new hues.
- Card surface: `bg-white/96 dark:bg-[#09090b]/96` + `backdrop-blur-md` +
  `shadow-sm` + `border-[#71717a]/25` (nearly opaque so buried text never
  bleeds through the glass).
- Type: Space Grotesk display, Inter body, JetBrains Mono labels. Tech pills use
  the exact Expertise chip recipe; corner `+` markers echo the AeroShards motif.
- Card top row: `01` + short solid hairline + `+` + long gradient hairline +
  `GITHUB ↗` ghost pill — the original straight-line ruler with the plus kept
  (dashed literal dashes were explicitly rejected).
- Background: `AeroShards` (graphite preset, `markers="plus"`, `placement="full"`
  at count 300) + gradient veil, `z-0` → `z-[1]` → content `z-10`/`z-20`.
  `onError` → graceful `bgFailed` fallback like every section.
- `overflow-clip` on the section (never `overflow-hidden` — sticky trap),
  `overflow-hidden` only on the sticky stage itself.
- The data `subtitle` field is kept in `data/projects.ts` but intentionally
  unrendered (no tagline, no gradient hairline under the title).

## Layout

- Title band: `top-[8%]` (just under the navbar), `SectionHeading centered`
  (centered at **every** breakpoint via the `centered` prop — About/Education
  keep the default left-on-lg behaviour).
- Card wrappers: `top-[23%] sm:top-[24%] lg:top-[27%]` — below the title band
  (title and first card never overlap), leaving a peek strip at the bottom for
  the queue.

## Tuning knobs (`ProjectsSection.tsx`)

| Constant | Effect |
|---|---|
| `TITLE_OUT_START/END` | When the title flies up and out |
| `CARD_START` / `CARD_WINDOW` | First card window / scroll share per card (adjacent) |
| `SMOOTH` | Scrub smoothing rate (higher = tighter to the wheel) |
| `STACK_DROP` / `STACK_SCALE` / `STACK_DIM` | Deck fan: peek height, shrink, dim per level |
| `TILTS` / `ENTRY_TILTS` | Loose-pile settle / entry rotation |

## Verified

- `tsc -b` clean, `vite build` clean, `oxlint` 0 errors (pre-existing warnings
  in older files only).
- Headless Chrome runtime: 0 console/page errors; light + dark, desktop 1440×900,
  mobile 390×844 confirmed: joint title+card entrance during the dial handoff,
  centered title, title exit while stack holds, scrubbed one-by-one stacking with
  the next card peeking first, finished fan, ruler rows, watermark, no ghosting.
- Note: headless software rendering throttles `requestAnimationFrame` (~1 fps) —
  screenshots need frame pumping to sample settled states. Real GPUs run 60fps.

# Expertise — Dial Stage (replacement)

Replaces the old CardSwap/Shelf/ASCIIText deck with the **semicircular dial**
stage (ported 1:1 from the alternate portfolio fork). Same Graphite design
system, same journey-buffer integration — no new colors.

## Files

| File | Change |
|---|---|
| `src/components/expertise/ExpertiseWheel.tsx` | **added** — SVG dial: 10 segments, lucide icons, rim/pointer, 900ms eased rotation |
| `src/components/sections/ExpertiseStage.tsx` | **replaced** — TechText "Expertise" entrance → lifts away as the dial assembles; category copy + tool-logo chips on top |
| `src/data/expertise.ts` | **replaced** — 10 disciplines × 8 tools (`shortTitle` drives dial labels) |
| `src/components/sections/JourneyTimeline.tsx` | **updated** — dial detents, `onSelect` scroll-jump (`scrollToExpertiseCategory`), track `1500vh` |
| `src/components/expertise/{CardSwap,Shelf,ASCIIText}.tsx` | **deleted** |
| `public/assets/expertise/*.svg` | +40 new brand marks (76 total) |

## How it works

- Assembled in-place inside the journey sticky stage after the Buffer Stop
  (entrance `p 0.68–0.72`, content `p 0.74–0.80`), then ten discrete scroll
  detents at `0.82 + 0.16·i/10` step the dial.
- The dial is a half-arc drum (`scaleY(0.72)`, masked at the bottom): active
  segment sits at the top pointer; neighbours flank it. Rotor rotates in
  `cubic-bezier(0.16, 1, 0.3, 1)`; segment icons counter-rotate to stay upright.
- **Interactions:** click a segment or arrow-key the `role="slider"` wrapper →
  `onSelect` → page scroll jumps to that detent (smooth, or instant under
  reduced motion). Scroll itself also steps detents.
- **Copy band (retuned 2026-12):** the category copy block (title/body/chips)
  is a flex band (`top-[9%] bottom-[24%] lg:bottom-[38%]`, `items-center`) —
  vertically centered in the free space between the navbar and the wheel so
  the gap above the copy reads the same as the gap below it (≈160–190px both
  sides at 390/820/1440), without ever overlapping the wheel.
- **Pointer fix (applied here, also fixes the fork):** the journey drag-scrub
  handler captured every pointerdown, which swallowed clicks on dial segments
  and TechText glyphs. The guard now skips `#expertise-stage` targets.

## Design-system compliance

- Dial palette via CSS vars on `.expertise-dial` / `.dark .expertise-dial` —
  graphite `#3f3f46`/`#71717a`, zinc ramp, white/`#09090b` only.
- Dark mode: active segment inverts (white plate, `#09090b` ink); near-black
  brand logos get `.dial-tool__logo--light` (`brightness(0) invert(1)`).
- Type: Space Grotesk titles, Inter body, tool chips match the site pill recipe.
- Reduced motion: no rotor transition, no copy animations; keyboard + clicks
  still work.

## Verified

- `tsc -b` / `vite build` clean; `oxlint` 0 errors (4 pre-existing warnings).
- Headless Chrome: 0 console/page errors; dial renders at 10 detents in light +
  dark + mobile (390px); segment click and Arrow-key both land scroll on the
  exact detent center; title entrance/exit choreography intact.

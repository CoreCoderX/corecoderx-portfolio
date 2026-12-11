# Certifications — Section Spec

The Certifications section follows the Projects stack. Its title and content
start immediately after the stack releases (the projects track ends at
`h-[340vh]` with the last card landing at ~92% of its range, and the section
begins with only `pt-[12vh]`–`pt-[14vh]` of air).

## 1. Shell

- `#certifications`, plain scroll flow (not pinned).
- Centered header, same language as Projects: `SectionHeading title="Certifications" centered`,
  then the intro line ("Somewhere between the hackathon coffee… click any one
  to read the fine print."). No eyebrow.
- Beneath: `CertTriPanel` (the strip), then the fullscreen `Viewer`.

## 2. Tri-panel geometry (pure DOM/CSS, no WebGL)

Percentages of the strip width `W`:

| token | desktop | narrow (<720px) |
|---|---|---|
| gap `G` | 2.4% | 3% |
| side `S` | (100−2G)·0.2 = 19.04% | 8% |
| centre `C` | 100−2G−2S = 57.12% | 79% |

- Strip height: `clamp(420px, 58vh, 700px)` / narrow `min(132vw, 620px)`.
- Native snap scroller (`overflow-x-auto`, `scroll-snap-type: x mandatory`):
  flex pages of `flex: 0 0 C%`, `scroll-snap-align: center`, gap `G%`, with an
  `S%` spacer at each end. Stride = `(C + G)%` of `W`.
- **Seamless loop**: the slots are `[last, 0…n−1, first]` — slot 0 is a twin of
  the last certificate and the last slot a twin of the first, so 10/10 always
  sits next to 01/10. When a gesture settles on an end twin the strip quietly
  (instantly, on scroll-end) jumps to its real twin.

## 3. Navigation — plain horizontal scroll

No controls (no arrows, counter or progress bars), no autoplay, no
scroll-driven or wheel-stepping logic. Just horizontal scrolling:

- **Touch / trackpad**: native swipe/scroll; the snap lands on one certificate.
- **Mouse drag**: pans the strip (`scroll-snap-type` off while dragging; on
  release the snap settles it). A drag never counts as a click.
- **Click**: a side card scrolls to that page; the centre card (or its
  "View certificate" pill) opens the Viewer.

The settled slot (`round(scrollLeft/stride)`) keys the story reveal and
labels; any scroll wakes the bend loop.

## 4. The bend

rAF loop (sleeps after 30 idle frames, woken by scroll/pointer):

- Signed page offset `o = (cardCenterX − W/2) / stride`; centrality
  `k = smoothstep(max(0, 1−|o|))`.
- Depth `d = D·k·(REST + SPEED·min(1, |s|·1.25))` with `D = B·clientHeight`,
  `B = 0.1` (`0.6` narrow), `REST = 0.16`, `SPEED = 0.32`; `s` = eased card
  velocity (`vmax = 0.3·W`).
- Top and bottom edges bow inwards (`d·sin²(qπ/2)²`, split `u0 = 0.5 − 0.1·lean`),
  drawn as a `path()` clip on the card shell **and** on the picture box. Story
  +/− `bp = B·th·REST` padding clears the dip.
- Story lag `−s·8px`; sheen band at `u0` (`rgba(255,255,255,.3)` / `.07` dark,
  opacity ∝ d/D). Reduced motion: `DUR = 0`, instant settling.

## 5. Images and card visuals

- **Assets**: every certificate is normalised to ONE landscape canvas
  (1600×1131, √2), fitted and centred on white (portrait sources get white side
  bands), encoded as WebP (q85). Sources are EXIF-transposed first. Edit point:
  `public/assets/certs/cert-*.webp` + `src/data/certifications.ts`.
- **Picture panel**: `absolute` box inset 8px, `rounded-[14px]`, `bg-white` —
  the image is `object-contain` and its white canvas merges with the panel, so
  the certificate always fits perfectly with no visible background, landscape
  or portrait.
- 2-layer drop-shadow wrapper around the clipped shell
  `bg-white dark:bg-[#18181b]`.
- **Story** (centre card): desktop left `calc(var(--cw)·0.4)`, clip-path reveal
  over `350ms cubic-bezier(0.65,0,0.35,1)`; narrow: bottom `44%` band.
  The picture panel carries a soft ink shadow so the slide reads on white.
  Mono row `01 / 10 · CATEGORY · YEAR`, display-font title, humorous one-liner,
  CTA pill "View certificate" with a rotating circular arrow.
- **Side cards**: foot scrim — palette white `rgba(255,255,255,.88)` in light
  with zinc-700 caption, palette ink `rgba(9,9,11,.88)` in dark with zinc-100
  caption; number + title, hover pill "Previous/Next" (hidden
  `@media (hover:none)`), `scale(1.05)` on hover.

## 6. Fullscreen Viewer (FLIP)

Opened from any card/CTA. `fixed inset-0 z-[100]`, backdrop
`bg-[#09090b]/92` + blur. The framed sheet **grows out of its panel**: a FLIP
from the panel's picture rect to the centred viewer rect
(`560ms cubic-bezier(0.16,1,0.3,1)`), and folds back into the panel on close.
The caption fades in after the sheet lands (320ms delay). Prev/next circles,
close ×, Esc, ←/→, click-outside; body scroll-lock; reduced motion = instant.

## 7. Content

`src/data/certifications.ts` — `Certificate { id, title, meta, year?, text,
src, alt }`, 10 entries, each with a one-line joke in the portfolio's voice.

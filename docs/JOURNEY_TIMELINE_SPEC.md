# The Journey — 3D Timeline Section

Drop-in, scroll-driven, first-person 3D ribbon timeline for the CoreCoderX portfolio.
Built to the existing **Graphite** design system — no new colors were introduced.

## Files added

| File | Purpose |
|---|---|
| `src/components/sections/JourneyTimeline.tsx` | Section shell: heading, sticky scroll stage, chapter cards, rail, progress hairline, drag/throw input |
| `src/components/journey/JourneyScene.tsx` | three.js scene: custom ribbon geometry + shaders, camera rig, chapter gates, particles |
| `src/components/journey/CircularText.tsx` | Dependency-free SVG circular-text ring (React Bits style, no `motion` dep) |
| `src/data/journey.ts` | Chapter content + node positions (`JOURNEY`, `JOURNEY_NODE_T`) |

**Provisional wiring:** `src/App.tsx` renders `<JourneyTimeline />` right after `<Hero />`
with a `TODO(agent)` comment. Move it after the About/Education section.

## Design-system compliance

- Colors only from `GRAPHITE_COLORS` (`#3f3f46`, `#71717a`), the zinc ramp, white/`#09090b`,
  and opacity derivatives. No new hues.
- Type: Space Grotesk display, Inter body, JetBrains Mono labels (same stacks as Hero).
- Reuses the vendored React Bits: `TechText` ("The Journey" wordmark) and `AeroShards`
  (background, `markers="plus"`, graphite preset, glass).
- Motion language matches Lanyard/TechText: exponential damping, layered sine idle drift,
  pointer parallax, intro reveals. No linear lerps, no emoji, no pulse dots.
- Light/dark via `useTheme().isDark`; the scene branches on a `uLightMode` shader uniform.

## How it works

- **Scroll track:** `h-[520vh]`. A `sticky` full-viewport stage holds the canvas; scroll position
  maps to `progressRef.current ∈ [0,1]`.
- **Physics:** the camera parameter `u` chases the scroll target through a spring-damper
  (`stiffness 68`, `damping 7.2`) → natural lag + overshoot. Banking roll is derived from the
  curve's turn rate; FOV widens slightly with scroll speed; idle breeze sway when stationary.
- **Ribbon:** custom closed box-strip `BufferGeometry` swept along a Catmull-Rom curve that
  serpentines **centre → right → left → right → left → centre** (2023 lands right, as briefed).
  Custom `ShaderMaterial`: graphite body, flowing centre dashes, faint spine, edge + fresnel glow,
  distance haze, and a glow burst at the active chapter.
- **Chapter gates:** metallic graphite torus rings (MeshPhysicalMaterial + PMREM gradient env)
  perpendicular to the path; the camera flies through them. Each carries a billboarded
  `year ✦ title` circular-text texture and a glow sprite. The nearest gate scales up and brightens.
- **Content:** HTML cards (crisper than 3D text) alternate left/right, centred on desktop and
  docked to the bottom on mobile. They cross-fade/slide on chapter change.
- **Input:** native scroll (touch included) + horizontal drag-to-scrub with throw momentum
  (`touch-action: pan-y` keeps vertical scrolling native). Mouse move = subtle camera parallax.
- **Chrome:** top progress hairline, right-side chapter rail (click to jump), "Scroll to travel" hint.

## Integration notes for your agent

1. Copy the four files into the same paths.
2. Move `<JourneyTimeline />` in `App.tsx` to after About/Education.
3. **Do not wrap it in an `overflow-hidden` ancestor.** `position: sticky` breaks inside
   `overflow: hidden`; the section uses `overflow-clip` instead (clips without creating a
   scroll container). If you must change it, keep `overflow-clip`.
4. Content edits: change `src/data/journey.ts` only. `side` controls which edge the card sits on.
5. No new dependencies. `three` is already installed.

## Tuning knobs (`JourneyScene.tsx`)

| Constant | Effect |
|---|---|
| `RIBBON_POINTS` | Path shape / serpentine amplitude |
| `RIBBON_HALF_WIDTH` | Ribbon width (0.62) |
| `CAMERA_HEIGHT` | First-person height above the ribbon (1.12) |
| `RING_RADIUS` | Chapter gate size (1.5) |
| spring `stiffness` / `damping` | Scroll feel (lower damping = more overshoot) |
| `uOpacity`, shader `glowAmt` | Ribbon presence |

## Repository layout

```text
portfolio/
├── docs/            # design brief + this spec
├── public/assets/   # optimised images used by the app
├── src/             # app source
├── index.html
├── package.json / package-lock.json
├── tsconfig*.json
└── vite.config.ts
```
Raw uploads and the original zip were removed; `node_modules/` and `dist/` are git-ignored.

## Revisions (v2)

1. Removed the "My path so far" kicker and the "Five chapters…" subtext — heading is just the wordmark + badge.
2. Heading alignment: centred on mobile, left on desktop (`lg:` breakpoint).
3. Gate bead is now a finished metallic fitting (physical material + clearcoat + accent emissive),
   wrapped by a small clasp ring, with a tighter glow.
4. Ring text is drawn bold and tinted per theme, on **two back-to-back planes** so it reads correctly
   from both directions; base opacity raised so it is legible before you arrive.
5. Chapter rail markers are dashes (active dash lengthens), not dots.
6. The circular "scroll to travel" badge sits immediately to the right of the title (title column is a
   fixed `lg:w-[580px]`), and centred beneath it on mobile.

## Revisions (v2.1)

7. Ring text order fixed — the phrase is centred on the top of the ring, so it reads **"2024 Genesis"**
   (year first) left-to-right instead of showing the tail of the previous copy.
8. Gate bead finished — brushed graphite-metal roughness map + a perpendicular eyelet ring, and the glow
   halo now fades out as you approach so it never resolves into a flat ball up close.

## Verified

- `tsc -b` clean, `vite build` clean, `oxlint` clean for the new files.
- Headless Chrome runtime: 0 console/page errors; chapter index advances 0→4 while scrolling;
  light + dark + mobile (390px) layouts confirmed; ribbon/gates/panels/rail/hairline all paint.

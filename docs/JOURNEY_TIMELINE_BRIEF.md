# Journey Timeline — Design System Brief (read-only analysis)

> Source: `portfolio/` (React 19 + TS + Vite + Tailwind v4). Extracted 2026-12-05.
> Rule: **no new colors**. Everything derives from the tokens below.

## 1. Stack & constraints

- React 19.3, TypeScript (strict: `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax` → use `import type`), Vite 8.
- Tailwind CSS v4 via `@tailwindcss/vite`; theme declared in `@theme` block in `src/index.css`.
- `oxlint` with `react/rules-of-hooks: error`.
- three `0.187` + `vgpu` (WebGPU shader lib) are already dependencies — timeline can reuse both.
- Fonts loaded in `index.html`: **Space Grotesk** (500/600/700), **Inter** (400/500/600/700), **JetBrains Mono** (400/500/600).
- Theme: `ThemeContext` (`light` default, persisted in `localStorage['corecoderx-theme']`, toggles `.dark` on `<html>`).

## 2. Color tokens (the entire palette)

| Token | Value | Usage |
|---|---|---|
| `--color-graphite-dark` / `GRAPHITE_COLORS.primary` | `#3f3f46` | Primary text, primary buttons, shard base, selection bg (light) |
| `--color-graphite-light` / `GRAPHITE_COLORS.secondary` | `#71717a` | Muted text, borders `/30–/45`, accent, selection bg (dark) |
| Light bg | `#ffffff` | Page background (light) |
| Dark bg | `#09090b` | Page background (dark) |
| Light text | `#3f3f46` | Body text (light) |
| Dark text | `#f4f4f5` (zinc-100) | Body text (dark) |
| Dark muted | `zinc-400` / `zinc-500` | Secondary text (dark) |
| Hover darken | `#27272a` | Primary button hover (light) |
| Strap / near-black | `#111111` | Lanyard strap (light), chip bg |
| Metal | `#4d4f55` | Lanyard graphite metal (`metalness: 1`) |
| White | `#ffffff` | Card faces, light strap |

Tailwind zinc ramp in use: `zinc-100, 200, 300, 400, 500, 900` (plus `zinc-950`-ish `#09090b` bg).

**Derived, allowed:** opacity variants of the above (`/10 /15 /20 /30 /35 /40 /45 /55 /60 /70 /75`), gradients between them, and shader mixing of the two graphite tones. Nothing outside this set.

## 3. Typography & UI language

- Display: `font-[var(--font-display)]` = Space Grotesk, tight tracking (`tracking-tight`, name at `-0.04`).
- Body: Inter. Mono labels: JetBrains Mono, uppercase, wide tracking (`0.14em`–`0.2em`), 11–12px.
- Pills: `rounded-full` buttons/chips; `rounded-lg` focus rings.
- Elevation: `shadow-sm` only; depth comes from `backdrop-blur-md` + translucent fills (`bg-white/75`, `bg-[#09090b]/70`).
- Motion: `transition-all duration-200`, hover `-translate-y-0.5`, theme cross-fade `260ms`, `scroll-behavior: smooth`.
- Icons: `lucide-react` (18–20px, `h-4 w-4` inline), stroke/fill currentColor.

## 4. Motion & physics vocabulary (match this feel)

- **Lanyard** (`three`): verlet-ish body with `gravity`, `damping`, `elasticity`, `breeze` (layered sine wind), pointer drag with throw velocity, flip on tap. Defaults: `gravity 1, damping 0.5, elasticity 0.5, breeze 0.45`.
- **TechText**: exponential `approach(current, target, dt, seconds)` smoothing; spring offsets for glyph drag; `reveal="letter"`, dashed stroke, specks, sweep idle motion.
- **AeroShards** (`vgpu` WGSL): glass shard field, `placement="left"`, `material="glass"`, `markers="plus"`, mouse repel, click pulse, hold-to-gather, `intro`, `dpr 2`.
- Common thread: **eased/exponential damping, layered sine idle motion, pointer-parallax, intro reveals** — no linear lerps, no harsh snaps.

## 5. Section conventions

- Sections are `<section className="relative ... overflow-hidden bg-white dark:bg-[#09090b]">`.
- Fixed transparent `Navbar` (`z-40`) overlays; content `z-20`; background canvas `z-0`, gradient veil `z-[1]`.
- Max content width `max-w-7xl`, padding `px-5 sm:px-8 md:px-10 lg:px-12`.
- Desktop breakpoint for layout switching: `1024px` (`useIsDesktop`).
- Mobile stacks vertically; touch hints in mono 11px ("Drag, throw or tap badge to flip").
- Accessibility: `sr-only` headings, `aria-hidden` decorations, `focus-visible` rings, reduced-motion respected inside reactbits.

## 6. Timeline build notes (for implementation later)

- Reuse `GRAPHITE_COLORS` + zinc ramp only; drive shader uniforms from `isDark` (same `lightMode` pattern as AeroShards).
- Scroll-driven with momentum: scroll velocity → camera dolly/rotation with damping + snap to nearest year node; touch drag with throw/inertia (`touch-action: pan-y` so page scroll still works).
- Physics feel: spring-damper on camera rig, eased node activation, layered sine idle drift — consistent with Lanyard/TechText.
- Keep it a self-contained section component (e.g. `src/components/sections/JourneyTimeline.tsx`) + data in `src/data/profile.ts`-style module, so the agent can drop it in after the About/Education section.
- Respect `prefers-reduced-motion`; pause rendering when offscreen (`IntersectionObserver`) like the reactbits do.

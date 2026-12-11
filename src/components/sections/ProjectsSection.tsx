import { useEffect, useRef, useState } from 'react';
import AeroShards from '../reactbits/AeroShards';
import ProjectCard from '../projects/ProjectCard';
import SectionHeading from './SectionHeading';
import Reveal from './Reveal';
import { useTheme } from '../../context/ThemeContext';
import { GRAPHITE_COLORS } from '../../data/profile';
import { PROJECTS } from '../../data/projects';
import useIsDesktop from '../../hooks/useIsDesktop';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';

/* ------------------------------------------------------------------ */
/* Scroll choreography (progress within the track, 0..1)               */
/*                                                                     */
/*   approach         title + first card rise in together as the       */
/*                    stage slides into view (the queue of next cards   */
/*                    waits peeking below)                              */
/*   [0.01, 0.09]     title flies all the way up and out while the     */
/*                    stack stays                                       */
/*   0.11 + 0.23·(i-1) card i (i≥1) scrubs up onto the stack —         */
/*                    smoothstep over its window, adjacent windows so   */
/*                    each next card rises as the previous settles      */
/*   [0.80, 1]        finished stack holds, then scrolls away          */
/*                                                                     */
/* Entrances are continuous scroll-scrubbed transforms (reactbits      */
/* scroll-stack model) with light exponential smoothing — the next     */
/* card is always visible just below the stack before it lands.        */
/* ------------------------------------------------------------------ */
const TITLE_OUT_START = 0.01;
const TITLE_OUT_END = 0.16;
const CARD_START = 0.11;
const CARD_WINDOW = 0.27;

/* Scrub smoothing (1/s) — de-jitters wheel input, keeps motion buttery. */
const SMOOTH = 9;

/* Stack look: buried cards peek upward, shrink, and dim. */
const STACK_DROP = 19; // px each buried card peeks above the one on top
const STACK_SCALE = 0.055;
const STACK_BASE = 0.78;
const STACK_DIM = 0.2;

/* Loose-pile settle + entry tilt, alternating like a real stack. */
const TILTS = [-0.6, 0.5, -0.45, 0.6];
const ENTRY_TILTS = [2.2, -2.4, 1.9, -2.1];

export default function ProjectsSection() {
  const { isDark } = useTheme();
  const isDesktop = useIsDesktop(1024);
  const reducedMotion = usePrefersReducedMotion();

  const trackRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dimRefs = useRef<(HTMLDivElement | null)[]>([]);
  const progressRef = useRef(0);
  const isDesktopRef = useRef(isDesktop);

  const [bgFailed, setBgFailed] = useState(false);

  useEffect(() => {
    isDesktopRef.current = isDesktop;
  }, [isDesktop]);

  /* --- scroll → progress ------------------------------------------ */
  useEffect(() => {
    let raf = 0;

    const update = () => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
      progressRef.current = p;
    };

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  /* --- animation loop: title flight + continuous scrubbed cards ---- */
  useEffect(() => {
    if (reducedMotion) return;
    const track = trackRef.current;
    if (!track) return;

    const n = PROJECTS.length;
    const sm = new Array<number>(n).fill(0); // smoothed entrance 0..1
    const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
    let raf = 0;
    let last = 0;
    let clock = 0;
    let visible = false;
    let alive = true;

    const tick = (now: number) => {
      raf = 0;
      if (!alive || !visible) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      clock += dt;

      const p = progressRef.current;
      const vh = window.innerHeight / 100;

      // eased pointer parallax (desktop only)
      const wantX = isDesktopRef.current ? pointer.x : 0;
      const wantY = isDesktopRef.current ? pointer.y : 0;
      pointer.sx += (wantX - pointer.sx) * Math.min(1, dt * 3.2);
      pointer.sy += (wantY - pointer.sy) * Math.min(1, dt * 3.2);

      // Title + first card ride in together as the stage approaches the
      // viewport; the title then flies all the way up and out while the
      // stack stays put.
      const trackRect = track.getBoundingClientRect();
      const tin = Math.min(
        1,
        Math.max(0, (window.innerHeight - trackRect.top) / (window.innerHeight * 0.7)),
      );
      const tout = Math.min(
        1,
        Math.max(0, (p - TITLE_OUT_START) / (TITLE_OUT_END - TITLE_OUT_START)),
      );
      // smoothstep, like the expertise title: the exit is a slow, visible
      // fade with a gentle upward drift — not a fly-out
      const t = tout * tout * (3 - 2 * tout);
      const title = titleRef.current;
      if (title) {
        const ty = (1 - tin) * 18 - t * 16;
        title.style.transform = `translate3d(${(pointer.sx * -10).toFixed(2)}px, ${(ty * vh).toFixed(2)}px, 0)`;
        title.style.opacity = String(Math.max(0, Math.min(1, tin * (1 - t))));
      }

      // Card geometry: each waiting card parks just below the tallest
      // card's bottom edge — the next card is always visible before it
      // stacks (reactbits scroll-stack). The queue closes ranks as the
      // cards ahead of it land.
      let maxH = 0;
      for (let i = 0; i < n; i++) maxH = Math.max(maxH, cardRefs.current[i]?.offsetHeight ?? 0);
      const wrapTop = cardRefs.current[0]?.parentElement?.offsetTop ?? 0;
      const peek = Math.max(6, Math.min(28, window.innerHeight - wrapTop - maxH - 14));
      const entryBase = maxH + peek;
      const stagger = vh * 7.5;

      for (let i = 0; i < n; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;

        // Continuous scrubbed entrance. Card 0 rides in with the title
        // (same approach driver); the rest smoothstep over their window.
        const target =
          i === 0
            ? tin
            : (() => {
                const s = CARD_START + (i - 1) * CARD_WINDOW;
                const raw = Math.min(1, Math.max(0, (p - s) / CARD_WINDOW));
                return raw * raw * (3 - 2 * raw);
              })();
        sm[i] += (target - sm[i]) * Math.min(1, dt * SMOOTH);
        const e = sm[i];

        // Queue position among not-yet-landed cards + burial depth.
        let queue = i;
        for (let j = 0; j < i; j++) queue -= sm[j];
        queue = Math.max(0, queue);
        let depth = 0;
        for (let j = i + 1; j < n; j++) depth += sm[j];

        const scale = Math.max(STACK_BASE, 1 - depth * STACK_SCALE);
        const dim = Math.min(0.5, depth * STACK_DIM);
        const tilt = TILTS[i % TILTS.length];
        const entryTilt = ENTRY_TILTS[i % ENTRY_TILTS.length];

        // layered-sine idle breeze once settled + pointer parallax
        const breezeY = Math.sin(clock * 0.65 + i * 1.35) * 2.4 * e;
        const breezeR = Math.sin(clock * 0.5 + i * 0.9) * 0.14 * e;
        const parX = pointer.sx * -16 * (1 - depth * 0.15) * e;
        const parY = pointer.sy * -8 * e;

        const y = (entryBase + queue * stagger) * (1 - e) - depth * STACK_DROP + breezeY + parY;
        const rot = tilt * e + entryTilt * (1 - e) + breezeR;

        el.style.transform = `translate3d(${parX.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)}) rotate(${rot.toFixed(3)}deg)`;
        el.style.opacity = '1'; // always solid — the waiting card peeks as a real card, never a ghost

        const dimEl = dimRefs.current[i];
        if (dimEl) dimEl.style.opacity = String(dim.toFixed(3));
      }

      raf = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (!raf && visible && alive) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? false;
        if (visible) {
          wake();
        } else {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { rootMargin: '12% 0px 12% 0px' },
    );
    io.observe(track);

    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX / window.innerWidth - 0.5;
      pointer.y = e.clientY / window.innerHeight - 0.5;
      wake();
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
    };
  }, [reducedMotion]);

  /* --- reduced motion: plain stacked list -------------------------- */
  if (reducedMotion) {
    return (
      <section
        id="projects"
        aria-label="Projects"
        className="relative w-full overflow-clip bg-white text-[#3f3f46] transition-colors duration-300 dark:bg-[#09090b] dark:text-zinc-100"
      >
        <div className="mx-auto w-full max-w-5xl px-5 py-20 sm:px-8 md:px-10 lg:px-12 lg:py-24 xl:px-16">
          <SectionHeading title="Projects" centered />
          <div className="mt-12 space-y-8">
            {PROJECTS.map((project, i) => (
              <Reveal key={project.id} delay={i * 80}>
                <ProjectCard project={project} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="projects"
      aria-label="Projects"
      className="relative w-full overflow-clip bg-white text-[#3f3f46] transition-colors duration-300 dark:bg-[#09090b] dark:text-zinc-100"
    >
      {/* ---------- Scroll track ---------- */}
      <div ref={trackRef} className="relative h-[340vh]">
        <div
          className="sticky top-0 h-[100svh] overflow-hidden bg-white supports-[height:100lvh]:h-[100lvh] dark:bg-[#09090b]"
          style={{ touchAction: 'pan-y' }}
        >
          {/* background: same AeroShards plus-marker field as the Hero */}
          {!bgFailed && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 opacity-70 dark:opacity-90"
            >
              <AeroShards
                shardColor={GRAPHITE_COLORS.primary}
                accentColor={GRAPHITE_COLORS.secondary}
                backgroundColor="transparent"
                placement="full"
                material="glass"
                markers="plus"
                count={300}
                mouseInteraction
                pulseOnClick={false}
                holdToGather={false}
                intro
                lightMode={!isDark}
                onError={() => setBgFailed(true)}
              />
            </div>
          )}

          {/* readability veil */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-white/45 via-transparent to-white/45 dark:from-[#09090b]/45 dark:via-transparent dark:to-[#09090b]/45"
          />

          {/* Title — centered, rides in with the first card, then fades up and out */}
          <div
            ref={titleRef}
            className="pointer-events-none absolute inset-x-0 top-[8%] z-20 px-5 will-change-transform sm:px-8 md:px-10 lg:px-12 xl:px-16 2xl:px-24"
            style={{ opacity: 0, transition: 'transform 120ms linear, opacity 160ms linear' }}
          >
            <div className="pointer-events-auto">
              <SectionHeading title="Projects" centered />
            </div>
          </div>

          {/* Card stack — continuous scrubbed entrances */}
          <div className="absolute inset-0 z-10">
            {PROJECTS.map((project, i) => (
              <div
                key={project.id}
                className="absolute inset-x-5 top-[23%] flex justify-center sm:inset-x-8 sm:top-[24%] md:inset-x-10 lg:inset-x-12 lg:top-[27%] xl:inset-x-16 2xl:inset-x-24"
              >
                <div
                  ref={(el) => {
                    cardRefs.current[i] = el;
                  }}
                  className="relative w-full max-w-5xl will-change-transform"
                  style={{
                    zIndex: 10 + i,
                    opacity: 0,
                    transform: 'translate3d(0, 120vh, 0)',
                    transformOrigin: '50% 0%',
                  }}
                >
                  <ProjectCard project={project} />
                  <div
                    ref={(el) => {
                      dimRefs.current[i] = el;
                    }}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-2xl bg-[#09090b] opacity-0"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

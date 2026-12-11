import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';

/* Tri-panel certificate strip — the three-card look from the reference
   design, rebuilt in pure DOM/CSS (no WebGL): the middle card takes 60%
   and opens into its story beside the certificate, the side cards take
   20% each and show just the picture.

   Paging is intentional and discrete: the arrow buttons, the dots, one
   arrow key or one mouse/touch drag advance exactly one certificate.
   Trackpad flicks are deliberately not a paging input (see the trackpad
   note further down). While the pointer is down the strip tracks it 1:1
   (no dead zone between the gesture and the motion); on release it
   settles onto the neighbouring card with a single eased transform — no
   native scroller, no per-frame bend loop, so the duration and easing
   are entirely ours. */

export interface CertSlide {
  image: string;
  title: string;
  category?: string;
  year?: string;
  text?: string;
}

export interface CertTriPanelProps {
  items: CertSlide[];
  onSelect?: (index: number, from: HTMLElement | null) => void;
}

/* Even, unhurried ease — the old quintic curve landed ~70% of the distance
   in the first fifth of the run, which read as a snap rather than a glide. */
const EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';
const DUR = 560;
/** horizontal drag travel that equals one card (trackpads flick 20-30px) */
const SWIPE_THRESHOLD = 24;
/** movement under this is just a click, not a swipe */
const MOVE_SUPPRESS = 6;

const pad2 = (v: number) => String(v).padStart(2, '0');
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** whole logical pixels: fractional x re-resamples the cards every frame */
const snap = (v: number) => Math.round(v);

export default function CertTriPanel({ items, onSelect }: CertTriPanelProps) {
  const { isDark } = useTheme();

  const n = items.length;
  // The strip loops with TWO twin slots on each side (n-2, n-1 … 0, 1).
  // One twin per side is not enough: at the wrap jump the peeking
  // neighbour on the far side would swap from empty space to a real
  // card (or vice versa), which reads as a flicker. With two twins the
  // neighbours visible during the wrap transition are identical before
  // and after the jump, so the swap is truly invisible.
  const extended = n > 2;
  const slots =
    n <= 1
      ? [0]
      : extended
        ? [n - 2, n - 1, ...items.map((_, i) => i), 0, 1]
        : [n - 1, ...items.map((_, i) => i), 0];
  const ns = slots.length;
  const firstReal = extended ? 2 : 1;
  const lastReal = firstReal + n - 1;
  const startSlot = n > 1 ? firstReal : 0;

  const [cur, setCur] = useState(() => startSlot);
  const curRef = useRef(startSlot);
  const [width, setWidth] = useState(0);
  const [narrow, setNarrow] = useState(false);
  const [instant, setInstant] = useState(true);
  const [dragging, setDragging] = useState(false);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragX, setDragX] = useState(0);
  const [reduce] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const jumpTimer = useRef(0);
  const swiped = useRef(false);
  const gesture = useRef<{
    x: number;
    y: number;
    dx: number;
    dy: number;
    /** largest horizontal excursion seen during the gesture (signed) */
    bestDx: number;
    /** largest vertical excursion seen during the gesture */
    maxDy: number;
    moved: number;
    startedAt: number;
  } | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const stepRef = useRef<(d: number) => void>(() => {});

  // geometry (percent of the strip): side cards 20%, centre 60% of what the
  // gaps leave; phones keep slivers at the sides
  const G = narrow ? 3 : 2.4;
  const S = narrow ? 8 : (100 - 2 * G) * 0.2;
  const C = 100 - 2 * G - 2 * S;

  // centre the current slot in the viewport, then follow the pointer
  const offset = width / 2 - ((S + cur * (C + G) + C / 2) / 100) * width;
  const dur = reduce ? 0 : DUR;
  // During an instant loop jump every per-card transition (picture
  // slide, story clip, scrim/title fades) must also be off — otherwise
  // cards whose neighbour-offset changes across the jump visibly morph
  // for another 560ms after the track has already landed.
  const cardDur = instant ? 0 : dur;

  /* ---- measure the viewport, then enable transitions ------------------ */
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    let raf = 0;
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const w = el.clientWidth;
        setWidth(w);
        setNarrow(w < 720);
      });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!width) return;
    setInstant(true);
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setInstant(false));
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [width]);

  useEffect(
    () => () => {
      window.clearTimeout(jumpTimer.current);
      cleanupRef.current?.();
    },
    [],
  );

  /* ---- discrete paging ------------------------------------------------ */
  const instantTimers = useRef<number[]>([]);

  const jumpTo = (target: number) => {
    setInstant(true);
    setDragging(false);
    setDragX(0);
    curRef.current = target;
    setCur(target);
    // Drop the no-transition flag once the jump has painted, so the next
    // user swipe animates again.
    instantTimers.current.forEach((id) => cancelAnimationFrame(id));
    const first = requestAnimationFrame(() => {
      const second = requestAnimationFrame(() => setInstant(false));
      instantTimers.current.push(second);
    });
    instantTimers.current.push(first);
  };

  const goTo = (target: number) => {
    if (ns <= 1) return;
    const next = clamp(target, 0, ns - 1);
    if (next === curRef.current) return;
    window.clearTimeout(jumpTimer.current);
    curRef.current = next;
    setCur(next);

    // If we landed on one of the edge twins, quietly swap to its real
    // counterpart once the slide finishes — the loop never shows a seam.
    if (next < firstReal || next > lastReal) {
      const real = next < firstReal ? next + n : next - n;
      jumpTimer.current = window.setTimeout(
        () => {
          if (curRef.current !== next) return;
          jumpTo(real);
        },
        dur + 90,
      );
    }
  };

  // One gesture = one step, enforced at each gesture source (pointer
  // commit fires once per gesture, wheel steps once per stream, clicks
  // after a swipe are suppressed) — deliberately NO global step lock:
  // a lock here silently swallows deliberate fast follow-up swipes.
  const step = (d: number) => goTo(curRef.current + d);
  stepRef.current = step;

  /* ---- trackpad flicks do not page -----------------------------------
     A horizontal trackpad gesture arrives as a stream of wheel events:
     the finger travel, then Chrome's momentum tail every frame for up
     to a second. There is no event in that stream that says "a new
     flick began", so any attempt to page on it either fires several
     times per flick or swallows a deliberate retry. Paging is therefore
     explicit — arrows, dots or a mouse/touch drag — and this listener
     only consumes the gesture so Chrome cannot read it as a back/forward
     navigation. The [role="dialog"] viewer keeps its own wheel input. */
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    // The whole section, not just the strip: the gesture is targeted at
    // whatever sits under the cursor.
    const el = viewport.closest('section') ?? viewport;
    const onWheel = (e: WheelEvent) => {
      if ((e.target as Element | null)?.closest?.('[role="dialog"]')) return;
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  /* ---- one swipe = one certificate -----------------------------------
     The pointer is tracked on window for the whole gesture, so leaving the
     strip mid-drag never strands it. Judging happens on the *furthest*
     horizontal excursion of the gesture (and the release point), not on
     the last move event: a fast flick can lift long before its final
     pointermove, and browsers may stop delivering moves (or send
     pointercancel) once they take the gesture over — none of that should
     discard a swipe the user clearly made.                              */
  const commit = (g: {
    x: number;
    y: number;
    dx: number;
    dy: number;
    bestDx: number;
    maxDy: number;
    moved: number;
  }) => {
    gesture.current = null;
    // Hand the inline transform back to React, which renders the resting one
    // (and whatever new offset a step below needs) on the next commit.
    const track = trackRef.current;
    if (track) track.style.transition = '';
    setDragging(false);
    setDragX(0);
    // furthest horizontal position reached (release can still be further)
    const dx = Math.abs(g.dx) > Math.abs(g.bestDx) ? g.dx : g.bestDx;
    const absDx = Math.abs(dx);
    const absDy = Math.max(Math.abs(g.dy), g.maxDy);
    if (g.moved > MOVE_SUPPRESS) {
      // suppress the release click (and any delayed synthetic click) so
      // a swipe that ends over a side card cannot also page via onClick
      swiped.current = true;
      window.setTimeout(() => {
        swiped.current = false;
      }, 350);
    }
    if (absDx > SWIPE_THRESHOLD && absDx > absDy * 1.05) {
      stepRef.current(dx < 0 ? 1 : -1);
    }
  };

  // Write the drag offset onto the track without going through React, so a
  // pointermove never waits for a render. `base` is the resting offset of
  // the render the gesture started in (a drag never changes `cur`). The
  // transform React renders while dragging is that resting one (dragX stays
  // 0); the transition must be "none" there too, otherwise every render
  // re-eases the transform back from the inline value.
  const paintDrag = (dx: number, base: number) => {
    const track = trackRef.current;
    if (!track) return;
    track.style.transition = 'none';
    track.style.transform = `translate3d(${snap(base + dx)}px, 0, 0)`;
  };
  // While the pointer is down the finger leads: cancel any settle in flight.
  // useLayoutEffect runs before the first paint of the dragging render, so
  // the strip does not flash back to the resting position first.
  useLayoutEffect(() => {
    if (!dragging) return;
    const track = trackRef.current;
    if (!track) return;
    const m = new DOMMatrixReadOnly(getComputedStyle(track).transform).m41;
    const resting = width / 2 - ((S + cur * (C + G) + C / 2) / 100) * width;
    // a computed style is always finite; the guard keeps a degenerate
    // "none" from parking the strip at 0
    const x = Math.abs(m) > 1 || m === resting ? m : resting;
    track.style.transition = 'none';
    track.style.transform = `translate3d(${snap(x)}px, 0, 0)`;
    // runs when the gesture starts; cur/width are read once, on purpose
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragging]);

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const g = {
      x: e.clientX,
      y: e.clientY,
      dx: 0,
      dy: 0,
      bestDx: 0,
      maxDy: 0,
      moved: 0,
      startedAt: performance.now(),
    };
    gesture.current = g;
    const base = offset;
    // cut any in-flight settle so the strip answers the finger immediately
    setDragging(true);

    function detach() {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('blur', onCancel);
      if (cleanupRef.current === detach) cleanupRef.current = null;
    }

    function finish() {
      detach();
      if (gesture.current !== g) return;
      commit(g);
    }

    function track(ev: PointerEvent) {
      g.dx = ev.clientX - g.x;
      g.dy = ev.clientY - g.y;
      if (Math.abs(g.dx) > Math.abs(g.bestDx)) g.bestDx = g.dx;
      g.maxDy = Math.max(g.maxDy, Math.abs(g.dy));
      g.moved = Math.max(g.moved, Math.abs(g.dx), Math.abs(g.dy));
    }

    function onMove(ev: PointerEvent) {
      // No early vertical abort: real swipes often start diagonally and
      // straighten out, and killing the gesture on an early vertical
      // blip made fast swipes randomly fail. Dominance is judged once
      // at release; true scroll takeovers arrive as pointercancel.
      track(ev);
      // Follow the finger by writing the transform straight onto the track.
      // setDragX() re-rendered the whole strip — twelve cards, each with its
      // own inline styles, clip-paths and shadows — on every pointermove,
      // competing with the very next frame: that was the drag feeling
      // laggy and shaky while the arrow buttons glided smoothly.
      paintDrag(g.dx, base);
    }

    function onUp(ev: PointerEvent) {
      track(ev);
      finish();
    }

    function onCancel() {
      // The browser claimed this gesture (scroll takeover / system
      // gesture). Keep whatever horizontal travel the user already made
      // — commit() decides whether it was a swipe or a scroll.
      finish();
    }

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('blur', onCancel);
    cleanupRef.current = detach;
  };

  return (
    <div className="w-full select-none">
      <style>{`
        /* Phones pay for every large blurred layer twice over on a swipe.
           The mat already lifts the card off the page; skip the drop shadow
           and the frosted nav buttons there. */
        @media (max-width: 719px), (pointer: coarse) {
          .cert-face { filter: none !important }
          .cert-nav { -webkit-backdrop-filter: none !important; backdrop-filter: none !important }
        }
        .cert-hint { opacity: 0; transform: translateY(6px); transition: opacity .5s ease, transform .6s cubic-bezier(.16,1,.3,1); }
        .cert-side:hover .cert-hint { opacity: 1; transform: none; }
        @media (hover: none) { .cert-hint { display: none } }
        .cert-side:hover .cert-pic { transform: scale(1.05) }
      `}</style>

      <div
        ref={viewportRef}
        className="relative w-full overflow-hidden outline-none"
        style={{
          height: narrow ? 'min(132vw, 620px)' : 'clamp(430px, 60vh, 720px)',
          touchAction: 'pan-y',
          overscrollBehaviorX: 'none',
        }}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label="Certificates — use the arrows or arrow keys"
        onPointerDown={onDown}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            stepRef.current(-1);
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            stepRef.current(1);
          }
        }}
      >
        <div
          className="flex h-full"
          style={{
            gap: `${G}%`,
            // Rounding to whole device pixels matters here. Left on a
            // fractional x, the card borders, rounded corners and the
            // certificate image get re-resampled every frame of the glide,
            // which reads as a shimmer on a phone screen. Snapping keeps the
            // picture pixel-identical between frames; this is what keeps the
            // 30fps phones actually deliver looking steady.
            transform: `translate3d(${snap(offset + dragX)}px, 0, 0)`,
            transition:
              dragging || instant || !width ? 'none' : `transform ${dur}ms ${EASE}`,
            willChange: 'transform',
            ['--cw' as string]: `${(width * C) / 100}px`,
          }}
        >
          {/* edge spacer lets the first and last page sit in the middle */}
          <div aria-hidden className="shrink-0 grow-0" style={{ flex: `0 0 ${S}%` }} />

          {slots.map((idx, j) => {
            const p = items[idx];
            const o = j - cur;
            const on = j === cur;
            const far = Math.abs(o) > 1;
            return (
              <article
                key={j}
                aria-hidden={far}
                aria-label={far ? undefined : `${pad2(idx + 1)} of ${pad2(n)}: ${p.title}`}
                onClick={(e) => {
                  if (swiped.current) return;
                  if (on) {
                    onSelect?.(
                      idx,
                      (e.currentTarget as HTMLElement).querySelector('[data-cert-img]'),
                    );
                  } else {
                    goTo(j);
                  }
                }}
                className={`relative h-full shrink-0 grow-0 ${on ? '' : 'cert-side cursor-pointer'}`}
                // Only the centre card sits in front. If the side cards shared
                // a z-index together with the centre's `will-change`, the
                // browser had to keep every overlapping card holding a
                // drop-shadow filter and backdrop-blur in the same paint unit
                // and re-filter the whole strip each frame — far too heavy on
                // a phone, and the reason a swipe there lagged while desktop
                // was fine. Without a z-index they become their own
                // compositing layers and the strip just moves them.
                style={{ flex: `0 0 ${C}%`, zIndex: on ? 1 : undefined }}
              >
                <div
                  className="cert-face absolute inset-0"
                  style={{
                    // Light mode: keep the blur tight. The old 44px blur from
                    // both neighbouring cards filled the whole gap between
                    // them, reading as a solid grey slab on white.
                    filter: isDark
                      ? 'drop-shadow(0 26px 44px rgba(9,9,11,0.35)) drop-shadow(0 2px 6px rgba(9,9,11,0.18))'
                      : 'drop-shadow(0 10px 14px rgba(9,9,11,0.09)) drop-shadow(0 1px 3px rgba(9,9,11,0.05))',
                  }}
                >
                  <div className="absolute inset-0 overflow-hidden rounded-[18px] bg-white dark:bg-[#18181b]">
                    {/* the story — left 40% of the centre card (bottom 44% on phones) */}
                    {(() => {
                      const flow = `flex flex-col ${narrow ? 'px-5 pt-4 pb-5' : 'px-[clamp(22px,2.4vw,44px)] py-[clamp(22px,2.4vw,40px)]'}`;
                      const box: React.CSSProperties = narrow
                        ? {
                            left: 0,
                            bottom: 0,
                            width: 'var(--cw)',
                            height: '44%',
                            clipPath: `inset(0 calc(100% - ${on ? '100%' : o < 0 ? '0px' : '8px'}) 0 0)`,
                            transition: `clip-path ${cardDur}ms ${EASE}`,
                          }
                        : {
                            left: 0,
                            top: 0,
                            height: '100%',
                            width: 'calc(var(--cw) * 0.4)',
                            clipPath: `inset(0 calc(100% - ${on ? 'calc(var(--cw) * 0.4)' : o < 0 ? '0px' : '8px'}) 0 0)`,
                            transition: `clip-path ${cardDur}ms ${EASE}`,
                          };
                      return (
                        <div data-cert-story className={`absolute ${flow}`} style={box}>
                          <div className="flex items-center justify-between font-[var(--font-mono)] text-[11px] font-medium tracking-[0.18em] uppercase">
                            <span className="text-[#3f3f46] dark:text-zinc-200">
                              {pad2(idx + 1)}{' '}
                              <span className="text-[#71717a]/70 dark:text-zinc-500">/ {pad2(n)}</span>
                            </span>
                            {(p.category || p.year) && (
                              <span className="text-[#71717a] dark:text-zinc-400">
                                {[p.category, p.year].filter(Boolean).join(' · ')}
                              </span>
                            )}
                          </div>
                          <div className={narrow ? 'mt-3' : 'mt-auto'}>
                            <h3
                              className="font-[var(--font-display)] font-bold tracking-[-0.03em] text-[#3f3f46] dark:text-zinc-100"
                              style={{
                                fontSize: narrow ? 28 : 'clamp(30px, 3.1vw, 52px)',
                                lineHeight: 1,
                              }}
                            >
                              {p.title}
                            </h3>
                            {p.text && (
                              <p
                                className={`max-w-[36ch] leading-[1.55] text-[#71717a] dark:text-zinc-400 ${
                                  narrow ? 'mt-2 text-[13px]' : 'mt-4 text-[15px]'
                                }`}
                              >
                                {p.text}
                              </p>
                            )}
                          </div>
                          <div className={narrow ? 'mt-3' : 'mt-7'}>
                            <span
                              role="button"
                              tabIndex={on ? 0 : -1}
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelect?.(
                                  idx,
                                  (e.currentTarget as HTMLElement)
                                    .closest('article')
                                    ?.querySelector('[data-cert-img]') ?? null,
                                );
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  onSelect?.(
                                    idx,
                                    (e.currentTarget as HTMLElement)
                                      .closest('article')
                                      ?.querySelector('[data-cert-img]') ?? null,
                                  );
                                }
                              }}
                              className={`group/cta inline-flex cursor-pointer items-center gap-3 rounded-full bg-[#3f3f46] py-1.5 pr-1.5 pl-5 text-sm font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-[#3f3f46] focus-visible:ring-offset-2 dark:bg-zinc-200 dark:text-[#09090b] dark:focus-visible:ring-zinc-200 ${
                                on ? '' : 'pointer-events-none'
                              }`}
                            >
                              View certificate
                              <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-[#3f3f46] transition-transform duration-500 group-hover/cta:-rotate-45 dark:bg-[#09090b] dark:text-zinc-100">
                                <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                                  <path
                                    d="M3 8h10M9 4l4 4-4 4"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              </span>
                            </span>
                          </div>
                        </div>
                      );
                    })()}

                    {/* the picture: fills a side card inside a thin mat; in the centre it moves over for the story.
                        every certificate sits on the same landscape canvas on a plain white mat */}
                    <div
                      data-cert-img
                      className="absolute overflow-hidden rounded-[14px] bg-white"
                      style={{
                        boxShadow: isDark
                          ? '0 12px 32px rgba(9,9,11,0.35), 0 2px 8px rgba(9,9,11,0.18)'
                          : '0 8px 16px rgba(9,9,11,0.08), 0 2px 6px rgba(9,9,11,0.05)',
                        top: 8,
                        right: o > 0 ? 0 : 8,
                        left: on && !narrow ? 'calc(var(--cw) * 0.4)' : o < 0 ? 0 : 8,
                        bottom: on && narrow ? '44%' : 8,
                        transition: `left ${cardDur}ms ${EASE}, right ${cardDur}ms ${EASE}, bottom ${cardDur}ms ${EASE}`,
                      }}
                    >
                      <img
                        src={p.image}
                        alt={p.title}
                        draggable={false}
                        loading={Math.abs(o) <= 2 ? 'eager' : 'lazy'}
                        className="cert-pic absolute inset-0 h-full w-full object-contain transition-transform duration-[1200ms]"
                        style={{ transitionTimingFunction: EASE }}
                      />
                      {/* side cards carry their number and title on a soft scrim */}
                      <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background: isDark
                            ? 'linear-gradient(180deg, rgba(9,9,11,0) 45%, rgba(9,9,11,0.88) 100%)'
                            : 'linear-gradient(180deg, rgba(255,255,255,0) 45%, rgba(255,255,255,0.88) 100%)',
                          opacity: on ? 0 : 1,
                          transition: `opacity ${cardDur * 0.6}ms ease`,
                        }}
                      />
                      <div
                        className="pointer-events-none absolute right-0 bottom-0 left-0 p-4 text-[#3f3f46] dark:text-zinc-100"
                        style={{
                          opacity: on || narrow ? 0 : 1,
                          transition: `opacity ${instant ? 0 : on ? 200 : 700}ms ease ${on ? 0 : cardDur * 0.55}ms`,
                        }}
                      >
                        <div className="font-[var(--font-mono)] text-[10px] font-medium tracking-[0.2em] opacity-80">
                          {pad2(idx + 1)}
                        </div>
                        <div className="mt-1 truncate font-[var(--font-display)] text-[15px] font-bold tracking-tight">
                          {p.title}
                        </div>
                        <div className="cert-hint mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#3f3f46] py-1 pr-2 pl-3 text-[12px] font-medium text-white dark:bg-white/90 dark:text-[#3f3f46]">
                          {o < 0 ? 'Previous' : 'Next'}
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 16 16"
                            fill="none"
                            style={{ transform: o < 0 ? 'scaleX(-1)' : undefined }}
                          >
                            <path
                              d="M3 8h10M9 4l4 4-4 4"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}

          <div aria-hidden className="shrink-0 grow-0" style={{ flex: `0 0 ${S}%` }} />
        </div>
      </div>

      {/* explicit paging: one click, one certificate — nothing to debounce */}
      <div className="mt-5 flex items-center justify-center gap-5 sm:gap-7">
        <button
          type="button"
          aria-label="Previous certificate"
          onClick={() => stepRef.current(-1)}
          className="cert-nav grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-[#3f3f46]/18 bg-white/70 text-[#3f3f46] transition-colors hover:border-[#3f3f46]/45 hover:bg-white focus-visible:ring-2 focus-visible:ring-[#3f3f46]/40 focus-visible:outline-none dark:border-white/12 dark:bg-white/[0.06] dark:text-zinc-200 dark:hover:border-white/30 dark:hover:bg-white/[0.12] dark:focus-visible:ring-zinc-200/60"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ transform: 'scaleX(-1)' }}>
            <path
              d="M3 8h10M9 4l4 4-4 4"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <div className="flex items-center gap-2" role="group" aria-label="Choose a certificate">
          <span className="font-[var(--font-mono)] text-[11px] font-medium tracking-[0.18em] text-[#3f3f46] dark:text-zinc-200">
            {pad2(slots[cur] + 1)}
          </span>
          <span className="font-[var(--font-mono)] text-[11px] tracking-[0.18em] text-[#71717a]/70 dark:text-zinc-500">
            / {pad2(n)}
          </span>
          <div className="ml-1 flex items-center gap-1.5">
            {items.map((p, i) => {
              const active = slots[cur] === i;
              return (
                <button
                  key={i}
                  type="button"
                  aria-label={`Certificate ${pad2(i + 1)}: ${p.title}`}
                  aria-current={active || undefined}
                  onClick={() => goTo(firstReal + i)}
                  className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 focus-visible:ring-2 focus-visible:ring-[#3f3f46]/40 focus-visible:outline-none ${
                    active
                      ? 'w-5 bg-[#3f3f46] dark:bg-zinc-200'
                      : 'w-1.5 bg-[#3f3f46]/25 hover:bg-[#3f3f46]/60 dark:bg-white/20 dark:hover:bg-white/45'
                  }`}
                />
              );
            })}
          </div>
        </div>

        <button
          type="button"
          aria-label="Next certificate"
          onClick={() => stepRef.current(1)}
          className="cert-nav grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-[#3f3f46]/18 bg-white/70 text-[#3f3f46] transition-colors hover:border-[#3f3f46]/45 hover:bg-white focus-visible:ring-2 focus-visible:ring-[#3f3f46]/40 focus-visible:outline-none dark:border-white/12 dark:bg-white/[0.06] dark:text-zinc-200 dark:hover:border-white/30 dark:hover:bg-white/[0.12] dark:focus-visible:ring-zinc-200/60"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path
              d="M3 8h10M9 4l4 4-4 4"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';

/* Tri-panel certificate strip — the three-card look from the reference
   design, rebuilt in pure DOM/CSS (no WebGL): the middle card takes 60%
   and opens into its story beside the certificate, the side cards take
   20% each and show just the picture.

   Paging is now intentional and discrete: one horizontal swipe, one
   trackpad flick or one arrow key advances exactly one certificate. The
   strip is a single transformed track (no native scroller), so the
   transition duration and easing are fully under our control and the
   old per-frame scroll-driven bend loop is gone — smoother, lighter. */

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

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const DUR = 620;
const SWIPE_THRESHOLD = 46;

const pad2 = (v: number) => String(v).padStart(2, '0');
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export default function CertTriPanel({ items, onSelect }: CertTriPanelProps) {
  const { isDark } = useTheme();

  const n = items.length;
  // the strip loops: slot 0 is a twin of the last certificate and the last
  // slot a twin of the first, so 10/10 always sits next to 01/10
  const slots = n <= 1 ? [0] : [n - 1, ...items.map((_, i) => i), 0];
  const ns = slots.length;

  const [cur, setCur] = useState(() => (n > 1 ? 1 : 0));
  const curRef = useRef(n > 1 ? 1 : 0);
  const [width, setWidth] = useState(0);
  const [narrow, setNarrow] = useState(false);
  const [instant, setInstant] = useState(true);
  const [reduce] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const jumpTimer = useRef(0);
  const swiped = useRef(false);
  const stepRef = useRef<(d: number) => void>(() => {});

  // geometry (percent of the strip): side cards 20%, centre 60% of what the
  // gaps leave; phones keep slivers at the sides
  const G = narrow ? 3 : 2.4;
  const S = narrow ? 8 : (100 - 2 * G) * 0.2;
  const C = 100 - 2 * G - 2 * S;

  // centre the current slot in the viewport
  const offset = width / 2 - ((S + cur * (C + G) + C / 2) / 100) * width;
  const dur = reduce ? 0 : DUR;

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

  useEffect(() => () => window.clearTimeout(jumpTimer.current), []);

  /* ---- discrete paging ------------------------------------------------ */
  const instantTimers = useRef<number[]>([]);

  const jumpTo = (target: number) => {
    setInstant(true);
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
    if (next === 0 || next === ns - 1) {
      jumpTimer.current = window.setTimeout(
        () => {
          if (curRef.current !== next) return;
          jumpTo(next === 0 ? ns - 2 : 1);
        },
        dur + 90,
      );
    }
  };

  const step = (d: number) => goTo(curRef.current + d);
  stepRef.current = step;

  /* ---- horizontal wheel / trackpad flick ----------------------------- */
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    let lock = 0;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 10) return;
      e.preventDefault();
      const now = performance.now();
      if (now - lock < Math.min(DUR, 520) * 0.85) return;
      lock = now;
      stepRef.current(e.deltaX > 0 ? 1 : -1);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  /* ---- one touch / drag swipe = one certificate ---------------------- */
  const gesture = useRef<{ x: number; y: number } | null>(null);
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    gesture.current = { x: e.clientX, y: e.clientY };
  };
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (Math.abs(dx) > SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy) * 1.15) {
      swiped.current = true;
      window.setTimeout(() => {
        swiped.current = false;
      }, 80);
      stepRef.current(dx < 0 ? 1 : -1);
    }
  };
  const onCancel = () => {
    gesture.current = null;
  };

  return (
    <div className="w-full select-none">
      <style>{`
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
        }}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label="Certificates — swipe or use arrow keys"
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={onCancel}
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
            transform: `translate3d(${offset}px, 0, 0)`,
            transition: instant || !width ? 'none' : `transform ${dur}ms ${EASE}`,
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
                aria-label={`${pad2(idx + 1)} of ${pad2(n)}: ${p.title}`}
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
                style={{ flex: `0 0 ${C}%`, zIndex: on ? 2 : 1 }}
              >
                <div
                  className="absolute inset-0"
                  style={{
                    filter:
                      'drop-shadow(0 26px 44px rgba(9,9,11,0.13)) drop-shadow(0 2px 6px rgba(9,9,11,0.06))',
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
                            transition: `clip-path ${dur}ms ${EASE}`,
                          }
                        : {
                            left: 0,
                            top: 0,
                            height: '100%',
                            width: 'calc(var(--cw) * 0.4)',
                            clipPath: `inset(0 calc(100% - ${on ? 'calc(var(--cw) * 0.4)' : o < 0 ? '0px' : '8px'}) 0 0)`,
                            transition: `clip-path ${dur}ms ${EASE}`,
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
                        boxShadow:
                          '0 12px 32px rgba(9,9,11,0.12), 0 2px 8px rgba(9,9,11,0.06)',
                        top: 8,
                        right: o > 0 ? 0 : 8,
                        left: on && !narrow ? 'calc(var(--cw) * 0.4)' : o < 0 ? 0 : 8,
                        bottom: on && narrow ? '44%' : 8,
                        transition: `left ${dur}ms ${EASE}, right ${dur}ms ${EASE}, bottom ${dur}ms ${EASE}`,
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
                          transition: `opacity ${dur * 0.6}ms ease`,
                        }}
                      />
                      <div
                        className="pointer-events-none absolute right-0 bottom-0 left-0 p-4 text-[#3f3f46] dark:text-zinc-100"
                        style={{
                          opacity: on || narrow ? 0 : 1,
                          transition: `opacity ${on ? 200 : 700}ms ease ${on ? 0 : dur * 0.55}ms`,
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
    </div>
  );
}

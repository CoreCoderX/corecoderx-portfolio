import React, { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';

/* Tri-panel certificate strip — the three-card look from the reference
   design, rebuilt in pure DOM/CSS (no WebGL): the middle card takes 60%
   and opens into its story beside the certificate, the side cards take
   20% each and show just the picture. The strip is a native snap
   scroller: every scroll gesture (wheel, trackpad, swipe, drag, arrow
   keys) lands on exactly one certificate — discrete, no controls.

   The middle card is always bent — its top and bottom curve gently
   inwards (clip-path bow + light across the bend), and it flexes harder
   with its speed while moving, like a sheet of heavy paper pushed
   through air. */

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

// smooth in-out: quick, but the reveal always reads as a real transition
const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';
const DUR = 350;
const LAG = 8; // how far the story trails its card at full speed
const REST = 0.16; // the bend the middle card keeps when still (the mat absorbs it)
const SPEED = 0.32; // extra bend while the strip is moving

const pad2 = (v: number) => String(v).padStart(2, '0');
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// an outline with rounded corners whose top and bottom edges bow inwards by
// ft/fb; traced in short steps so any shape of bend can be drawn
function outline(w: number, h: number, ft: (x: number) => number, fb: (x: number) => number, a: number, b: number) {
  const N = 28;
  const r = (v: number) => Math.round(v * 10) / 10;
  const top: string[] = [], bot: string[] = [];
  for (let j = 0; j <= N; j++) {
    const x = a + ((w - b - a) * j) / N;
    top.push(`L ${r(x)} ${r(ft(x))}`);
    const xb = w - b - ((w - b - a) * j) / N;
    bot.push(`L ${r(xb)} ${r(h - fb(xb))}`);
  }
  return `path('M ${r(a)} ${r(ft(a))} ${top.join(' ')} Q ${r(w)} ${r(ft(w))} ${r(w)} ${r(ft(w) + b)} `
    + `L ${r(w)} ${r(h - fb(w) - b)} Q ${r(w)} ${r(h - fb(w))} ${r(w - b)} ${r(h - fb(w - b))} ${bot.join(' ')} `
    + `Q 0 ${r(h - fb(0))} 0 ${r(h - fb(0) - a)} L 0 ${r(ft(0) + a)} Q 0 ${r(ft(0))} ${r(a)} ${r(ft(a))} Z')`;
}

export default function CertTriPanel({ items, onSelect }: CertTriPanelProps) {
  const { isDark } = useTheme();
  const isDarkRef = useRef(isDark);
  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  const n = items.length;
  // the strip loops: slot 0 is a twin of the last certificate and the last
  // slot a twin of the first, so 10/10 always sits next to 01/10
  const slots = n <= 1 ? [0] : [n - 1, ...items.map((_, i) => i), 0];
  const ns = slots.length;
  // the slot the strip has settled on: the story, picture and labels key off it
  const [cur, setCur] = useState(() => (n > 1 ? 1 : 0));
  const curRef = useRef(n > 1 ? 1 : 0);

  const scrollerRef = useRef<HTMLDivElement>(null);
  const [th, setTh] = useState(0); // the strip's height in pixels: the bend is measured against it
  const [cw, setCw] = useState(0); // the centre card's width: text and picture are laid out against it
  const [narrow, setNarrow] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reduce] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  // geometry (percent of the strip): side cards 20%, centre 60% of what the
  // gaps leave; phones keep slivers at the sides
  const G = narrow ? 3 : 2.4;
  const S = narrow ? 8 : (100 - 2 * G) * 0.2;
  const C = 100 - 2 * G - 2 * S;

  // measure the strip and keep --cw (the centre card width in px) in sync;
  // the first measure also places the strip on its first real slot
  const placed = useRef(false);
  useEffect(() => {
    const t = scrollerRef.current;
    if (!t) return;
    let raf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const w = t.clientWidth;
        setTh(t.clientHeight);
        const nw = w < 720;
        setNarrow(nw);
        const g = nw ? 3 : 2.4, s = nw ? 8 : (100 - 2 * g) * 0.2;
        setCw((w * (100 - 2 * g - 2 * s)) / 100);
        if (!placed.current) {
          placed.current = true;
          if (n > 1) t.scrollLeft = (w * (100 - g - 2 * s)) / 100; // one stride: slot 1 centred
        }
      });
    });
    ro.observe(t);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [n]);

  // the bend loop sleeps when the strip is off screen
  useEffect(() => {
    const vis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', vis);
    const io = new IntersectionObserver(
      ([e]) => setHidden(!e.isIntersecting || document.hidden),
      { threshold: 0.25 },
    );
    if (scrollerRef.current) io.observe(scrollerRef.current);
    return () => {
      document.removeEventListener('visibilitychange', vis);
      io.disconnect();
    };
  }, []);

  // the settled slot follows the strip's scroll position — any scroll also
  // wakes the bend loop. When a gesture settles on one of the end twins the
  // strip quietly jumps to its real twin, so the loop is seamless.
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    let raf = 0, quiet = 0;
    const stride = () => (el.clientWidth * (C + G)) / 100;
    // the reveal follows the strip live: the moment a card crosses the
    // middle its story starts opening — no waiting for the scroll to end
    const apply = () => {
      raf = 0;
      const next = clamp(Math.round(el.scrollLeft / stride()), 0, ns - 1);
      if (next !== curRef.current) {
        curRef.current = next;
        setCur(next);
      }
    };
    // once the strip comes to rest, an end twin jumps to its real twin
    const settle = () => {
      const next = clamp(Math.round(el.scrollLeft / stride()), 0, ns - 1);
      if (el.dataset.dragging || ns <= 2) return;
      if (next === 0) {
        el.scrollLeft = (ns - 2) * stride();
        curRef.current = ns - 2;
        setCur(ns - 2);
      } else if (next === ns - 1) {
        el.scrollLeft = stride();
        curRef.current = 1;
        setCur(1);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
      clearTimeout(quiet);
      quiet = window.setTimeout(settle, 140);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
      clearTimeout(quiet);
    };
  }, [C, G, ns]);

  // mouse drag pans the strip (touch already scrolls natively); a drag
  // never counts as a click on the card
  const drag = useRef<{ x: number; left: number } | null>(null);
  const moved = useRef(false);
  const onDown = (e: React.PointerEvent) => {
    const el = scrollerRef.current;
    if (!el || e.button !== 0 || e.pointerType !== 'mouse') return;
    el.dataset.dragging = '1';
    drag.current = { x: e.clientX, left: el.scrollLeft };
    moved.current = false;
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = scrollerRef.current;
    if (!d || !el) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 6 && !moved.current) {
      moved.current = true;
      el.style.scrollSnapType = 'none'; // while dragging the hand is on the paper
      el.setPointerCapture(e.pointerId);
    }
    if (moved.current) el.scrollLeft = d.left - dx;
  };
  const onUp = () => {
    const el = scrollerRef.current;
    drag.current = null;
    if (!el) return;
    delete el.dataset.dragging;
    if (el.style.scrollSnapType) el.style.scrollSnapType = '';
    if (moved.current) {
      // let the snap settle the strip on one slot
      const stride = (el.clientWidth * (C + G)) / 100;
      el.scrollTo({
        left: clamp(Math.round(el.scrollLeft / stride), 0, ns - 1) * stride,
        behavior: reduce ? 'auto' : 'smooth',
      });
    }
  };

  const dur = reduce ? 0 : DUR;
  const B = 0.1 * (narrow ? 0.6 : 1); // phones are narrow, so their bend is shallower
  const bp = B * th * REST; // how far the resting middle card dips at its top and bottom

  // the bend: flat at rest, the card coming into the middle flexes while it
  // moves. Its top and bottom edges are drawn in by its speed, deepest just
  // behind its middle so the curve leans away from where it is going, and a
  // band of light crosses the bend.
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const memRef = useRef(new Map<HTMLElement, { cx: number; s: number; w: number }>());
  const kickRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (hidden) return;
    const R = 22, RI = 14;
    const set = (el: HTMLElement, k: string, v: string) => {
      if (el.dataset[k] !== v) {
        el.dataset[k] = v;
        (el.style as unknown as Record<string, string>)[k] = v;
      }
    };
    const mem = memRef.current;
    let raf = 0, last = performance.now(), still = 0;
    const wake = () => {
      still = 0;
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    kickRef.current = wake;
    // any scroll on the strip wakes the loop out of its sleep
    const sc0 = scrollerRef.current;
    sc0?.addEventListener('scroll', wake, { passive: true });
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const sc = scrollerRef.current;
      let busy = false;
      if (sc) {
        const W = sc.clientWidth, D = B * sc.clientHeight, vmax = W * 0.3;
        const stridePx = (W * (C + G)) / 100;

        cardRefs.current.forEach((el) => {
          if (!el) return;
          const w = el.offsetWidth, h = el.offsetHeight, x = el.offsetLeft - sc.scrollLeft, cx = x + w / 2;
          const mm = mem.get(el) || { cx, s: 0, w };
          if (Math.abs(cx - mm.cx) > 0.1 || Math.abs(w - mm.w) > 0.1) busy = true;
          mm.w = w;
          const v = clamp((cx - mm.cx) / dt / vmax, -1, 1);
          // a long jump (a side card clicked) is not motion
          const target = Math.abs(cx - mm.cx) > W * 0.4 ? 0 : v;
          mm.s += (target - mm.s) * Math.min(1, dt * 10);
          mm.cx = cx;
          mem.set(el, mm);
          const s = Math.abs(mm.s) < 0.002 ? 0 : mm.s;
          if (s) busy = true;
          // the bend belongs to the middle place: a card takes it on as it
          // grows into the middle. Movement draws it deeper.
          const o = (cx - W / 2) / stridePx;
          const g = Math.max(0, 1 - Math.abs(o));
          const k = g * g * (3 - 2 * g);
          const raw = D * k * (REST + SPEED * Math.min(1, Math.abs(s) * 1.25));
          const d = raw < 0.05 ? 0 : raw;
          const lean = clamp(s * 3, -1, 1);
          const u0 = 0.5 - 0.1 * lean;
          const bow = (X: number) => {
            if (d === 0) return 0;
            const u = clamp(X / w, 0, 1);
            const q = u < u0 ? u / u0 : (1 - u) / (1 - u0);
            return d * Math.sin((q * Math.PI) / 2) ** 2;
          };
          const rl = clamp(x, 0, R), rr = clamp(W - x - w, 0, R);
          const inner = el.firstElementChild as HTMLElement | null;
          if (inner) set(inner, 'clipPath', outline(w, h, bow, bow, Math.round(rl), Math.round(rr)));
          const img = el.querySelector('[data-cert-img]') as HTMLElement | null;
          if (img) {
            // the picture keeps an even mat: its edges follow the card's,
            // measured at the same point across the card
            const il = img.offsetLeft, iw = img.offsetWidth, ir = w - il - iw, ib = h - img.offsetTop - img.offsetHeight;
            const top = (xx: number) => bow(xx + il), bot = ib > 20 ? () => 0 : top;
            set(img, 'clipPath', outline(iw, img.offsetHeight, top, bot, Math.round(il > 1 ? RI : (RI * rl) / R), Math.round(ir > 1 ? RI : (RI * rr) / R)));
          }
          // the story arrives a beat late: it trails the card and catches up
          const lagT = Math.abs(s) < 0.004 ? 'none' : `translateX(${(-s * LAG).toFixed(1)}px)`;
          const story = el.querySelector('[data-cert-story]') as HTMLElement | null;
          if (story) set(story, 'transform', lagT);
          // light across the bend, brightest where the sheet curves towards you
          const sheen = el.querySelector('[data-cert-sheen]') as HTMLElement | null;
          if (sheen) {
            const p = Math.round(u0 * 100);
            const a = isDarkRef.current ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.3)';
            set(sheen, 'background', lean >= 0
              ? `linear-gradient(90deg, rgba(255,255,255,0) ${p - 14}%, ${a} ${p + 6}%, rgba(255,255,255,0) ${p + 30}%)`
              : `linear-gradient(270deg, rgba(255,255,255,0) ${100 - p - 14}%, ${a} ${100 - p + 6}%, rgba(255,255,255,0) ${100 - p + 30}%)`);
            set(sheen, 'opacity', String(Math.round(clamp((d / Math.max(1, D)) * (0.45 + Math.abs(s) * 1.2), 0, 1) * 100) / 100));
          }
        });
      }
      // once nothing has moved for half a second the loop sleeps
      still = busy ? 0 : still + 1;
      raf = still > 30 ? 0 : requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      sc0?.removeEventListener('scroll', wake);
      cancelAnimationFrame(raf);
    };
    // the loop reads live geometry; it restarts only when the layout mode changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hidden, B, S, C, G, narrow, n]);

  return (
    <div className="w-full select-none">
      <style>{`
        .cert-hint { opacity: 0; transform: translateY(6px); transition: opacity .5s ease, transform .6s cubic-bezier(.16,1,.3,1); }
        .cert-side:hover .cert-hint { opacity: 1; transform: none; }
        @media (hover: none) { .cert-hint { display: none } }
        .cert-side:hover .cert-pic { transform: scale(1.05) }
        .cert-scroll { scrollbar-width: none; -ms-overflow-style: none; }
        .cert-scroll::-webkit-scrollbar { display: none }
      `}</style>

      {/* the strip: a native snap scroller that runs to both screen edges */}
      <div
        ref={scrollerRef}
        className="cert-scroll relative w-full overflow-x-auto overflow-y-hidden outline-none"
        style={{
          height: narrow ? 'min(132vw, 620px)' : 'clamp(420px, 58vh, 700px)',
          scrollSnapType: 'x mandatory',
          ['--cw' as string]: `${cw}px`,
        }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label="Certificates"
      >
        <div className="flex h-full" style={{ gap: `${G}%` }}>
          {/* edge spacers let the first and last page sit in the middle */}
          <div aria-hidden className="shrink-0 grow-0" style={{ flex: `0 0 ${S}%` }} />
          {slots.map((idx, j) => {
            const p = items[idx];
            const o = j - cur;
            const on = j === cur;
            const far = Math.abs(o) > 1;
            return (
              <article
                key={j}
                ref={(el) => {
                  cardRefs.current[j] = el;
                }}
                data-on={on ? '1' : '0'}
                aria-hidden={far}
                aria-label={`${pad2(idx + 1)} of ${pad2(n)}: ${p.title}`}
                onClick={(e) => {
                  if (moved.current) return;
                  const el = scrollerRef.current;
                  if (!el) return;
                  if (Math.abs(o) === 1) {
                    const stride = (el.clientWidth * (C + G)) / 100;
                    el.scrollTo({ left: j * stride, behavior: reduce ? 'auto' : 'smooth' });
                  } else if (on) onSelect?.(idx, (e.currentTarget as HTMLElement).querySelector('[data-cert-img]'));
                }}
                className={`relative h-full shrink-0 grow-0 ${on ? '' : 'cert-side cursor-pointer'}`}
                style={{ flex: `0 0 ${C}%`, zIndex: on ? 2 : 1 }}
              >
                <div
                  className="absolute inset-0"
                  style={{ filter: 'drop-shadow(0 26px 44px rgba(9,9,11,0.13)) drop-shadow(0 2px 6px rgba(9,9,11,0.06))' }}
                >
                  <div className="absolute inset-0 overflow-hidden bg-white dark:bg-[#18181b]">
                    {/* the story — left 40% of the centre card; it is uncovered as the picture slides over */}
                    {(() => {
                      const pad: React.CSSProperties = narrow
                        ? { paddingBottom: `calc(20px + ${bp}px)` }
                        : { paddingTop: `calc(clamp(22px, 2.4vw, 40px) + ${bp}px)`, paddingBottom: `calc(clamp(22px, 2.4vw, 40px) + ${bp}px)` };
                      const flow = `flex flex-col ${narrow ? 'px-5 pt-4 pb-5' : 'px-[clamp(22px,2.4vw,44px)] py-[clamp(22px,2.4vw,40px)]'}`;
                      const box: React.CSSProperties = narrow
                        ? {
                            left: 0,
                            bottom: 0,
                            width: 'var(--cw)',
                            height: `calc(44% + ${bp}px)`,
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
                        <div data-cert-story className={`absolute ${flow}`} style={{ ...box, ...pad }}>
                          <div className="flex items-center justify-between font-[var(--font-mono)] text-[11px] font-medium tracking-[0.18em] uppercase">
                          <span className="text-[#3f3f46] dark:text-zinc-200">
                            {pad2(idx + 1)} <span className="text-[#71717a]/70 dark:text-zinc-500">/ {pad2(n)}</span>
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
                              style={{ fontSize: narrow ? 28 : 'clamp(30px, 3.1vw, 52px)', lineHeight: 1 }}
                            >
                              {p.title}
                            </h3>
                            {p.text && (
                              <p className={`max-w-[36ch] leading-[1.55] text-[#71717a] dark:text-zinc-400 ${narrow ? 'mt-2 text-[13px]' : 'mt-4 text-[15px]'}`}>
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
                                onSelect?.(idx, (e.currentTarget as HTMLElement).closest('article')?.querySelector('[data-cert-img]') ?? null);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  onSelect?.(idx, (e.currentTarget as HTMLElement).closest('article')?.querySelector('[data-cert-img]') ?? null);
                                }
                              }}
                              className={`group/cta inline-flex cursor-pointer items-center gap-3 rounded-full bg-[#3f3f46] py-1.5 pr-1.5 pl-5 text-sm font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-[#3f3f46] focus-visible:ring-offset-2 dark:bg-zinc-200 dark:text-[#09090b] dark:focus-visible:ring-zinc-200 ${on ? '' : 'pointer-events-none'}`}
                            >
                              View certificate
                              <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-[#3f3f46] transition-transform duration-500 group-hover/cta:-rotate-45 dark:bg-[#09090b] dark:text-zinc-100">
                                <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                                  <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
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
                        boxShadow: '0 12px 32px rgba(9,9,11,0.12), 0 2px 8px rgba(9,9,11,0.06)',
                        top: 8,
                        right: o > 0 ? 0 : 8,
                        left: on && !narrow ? 'calc(var(--cw) * 0.4)' : o < 0 ? 0 : 8,
                        bottom: on && narrow ? `calc(44% + ${bp}px)` : 8,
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
                      {/* side cards carry their number and title on a soft
                          scrim — palette ink over dark, palette white over
                          light, so the caption never turns to grey mush */}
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
                        style={{ opacity: on || narrow ? 0 : 1, transition: `opacity ${on ? 200 : 700}ms ease ${on ? 0 : dur * 0.55}ms` }}
                      >
                        <div className="font-[var(--font-mono)] text-[10px] font-medium tracking-[0.2em] opacity-80">{pad2(idx + 1)}</div>
                        <div className="mt-1 truncate font-[var(--font-display)] text-[15px] font-bold tracking-tight">{p.title}</div>
                        <div className="cert-hint mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#3f3f46] py-1 pr-2 pl-3 text-[12px] font-medium text-white dark:bg-white/90 dark:text-[#3f3f46]">
                          {o < 0 ? 'Previous' : 'Next'}
                          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" style={{ transform: o < 0 ? 'scaleX(-1)' : undefined }}>
                            <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </div>
                      </div>
                    </div>

                    <div data-cert-sheen aria-hidden className="pointer-events-none absolute inset-0" style={{ opacity: 0 }} />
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

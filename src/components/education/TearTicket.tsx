import { useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode } from 'react';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';

/** Pull distance (px) past which the stub comes free. */
const TEAR_DISTANCE = 96;
/** Visual limit of the pull (px). */
const MAX_PULL = 130;
/** Largest tilt toward the pointer (deg). */
const MAX_TILT = 6;
const HOLE_RADIUS = 3;
const NOTCH_RADIUS = 11;
const HOLE_COUNT = 14;

interface TearTicketProps {
  /** Artwork panel (top). */
  children: ReactNode;
  /** Tear-off stub (bottom). */
  stub: ReactNode;
  /** Accessible name for the stub control. */
  stubLabel: string;
  bodyMinHeight?: number;
  stubHeight?: number;
  className?: string;
}

/** Perforation + notch cut-outs along one edge, built as CSS masks so the paper stays flat. */
function edgeMask(edge: 'top' | 'bottom'): CSSProperties {
  const y = edge === 'bottom' ? '100%' : '0%';
  const holes = `radial-gradient(circle ${HOLE_RADIUS}px at 50% ${y}, transparent ${HOLE_RADIUS - 0.6}px, #000 ${HOLE_RADIUS + 0.6}px)`;
  const left = `radial-gradient(circle ${NOTCH_RADIUS}px at 0 ${y}, transparent ${NOTCH_RADIUS - 0.5}px, #000 ${NOTCH_RADIUS + 0.5}px)`;
  const right = `radial-gradient(circle ${NOTCH_RADIUS}px at 100% ${y}, transparent ${NOTCH_RADIUS - 0.5}px, #000 ${NOTCH_RADIUS + 0.5}px)`;
  const base = 'linear-gradient(#000, #000)';
  const image = [holes, left, right, base].join(', ');
  const size = `calc(100% / ${HOLE_COUNT}) 100%, 100% 100%, 100% 100%, 100% 100%`;
  const repeat = 'repeat-x, no-repeat, no-repeat, no-repeat';
  return {
    WebkitMaskImage: image,
    maskImage: image,
    WebkitMaskSize: size,
    maskSize: size,
    WebkitMaskRepeat: repeat,
    maskRepeat: repeat,
    WebkitMaskComposite: 'source-in',
    maskComposite: 'intersect',
  } as CSSProperties;
}

/**
 * Tear-off ticket. The artwork panel sits on top and the stub is perforated
 * along the seam. Hover tilts the ticket in 3D; pull the stub down past the
 * threshold (or press Enter / Space on it) to tear it free. Restore brings it back.
 */
export default function TearTicket({
  children,
  stub,
  stubLabel,
  bodyMinHeight = 300,
  stubHeight = 120,
  className = '',
}: TearTicketProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [torn, setTorn] = useState(false);
  const [pull, setPull] = useState(0);
  const [dragging, setDragging] = useState(false);
  const ticketRef = useRef<HTMLDivElement | null>(null);
  const drag = useRef<{
    id: number;
    startX: number;
    startY: number;
    lastY: number;
    decided: 'tear' | 'scroll' | null;
  } | null>(null);
  /** Which side the peel started from: -1 left, +1 right. */
  const [side, setSide] = useState(-1);

  const onRootMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== 'mouse' || !ticketRef.current) return;
    const rect = ticketRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    ticketRef.current.style.transform = `rotateX(${(-ny * MAX_TILT).toFixed(2)}deg) rotateY(${(nx * MAX_TILT).toFixed(2)}deg)`;
  };

  const onRootLeave = () => {
    if (ticketRef.current) ticketRef.current.style.transform = 'rotateX(0deg) rotateY(0deg)';
  };

  const tear = () => {
    drag.current = null;
    setDragging(false);
    setPull(0);
    setTorn(true);
  };

  const onStubDown = (e: PointerEvent<HTMLDivElement>) => {
    if (torn || (e.pointerType === 'mouse' && e.button !== 0)) return;
    // Remember *where* the peel began: grabbing the left half peels the
    // left corner up first, the right half peels the right one.
    const rect = e.currentTarget.getBoundingClientRect();
    setSide((e.clientX - rect.left) / Math.max(1, rect.width) < 0.5 ? -1 : 1);
    drag.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastY: e.clientY,
      decided: null,
    };
    setDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* capture is best-effort; move/up still fire on the stub */
    }
  };

  const onStubMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (e.pointerType !== 'mouse') {
      // Direction decides (touch/pen only): pull down or sideways tears;
      // swipe up is a normal page scroll, carried 1:1 by hand since
      // touch-none suppresses the native one. Without this the stub
      // dead-ended every scroll that started on it.
      const dyTotal = e.clientY - d.startY;
      const dxTotal = e.clientX - d.startX;
      if (!d.decided) {
        if (dyTotal > 10) d.decided = 'tear';
        else if (dyTotal < -10) d.decided = 'scroll';
        else if (Math.abs(dxTotal) > 14 && Math.abs(dxTotal) > Math.abs(dyTotal)) d.decided = 'tear';
      }
      if (d.decided === 'scroll') {
        const delta = d.lastY - e.clientY;
        d.lastY = e.clientY;
        if (delta) window.scrollTo({ top: window.scrollY + delta, behavior: 'instant' });
        return;
      }
      d.lastY = e.clientY;
      if (!d.decided) return;
    }
    // A peel is mostly downward, but a sideways drag counts too, so the
    // curve answers whichever way the corner is pulled.
    const dy = e.clientY - d.startY;
    const dx = Math.abs(e.clientX - d.startX) * 0.6;
    setPull(Math.min(MAX_PULL, Math.max(0, Math.max(dy, dx))));
  };

  const onStubUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (d.decided === 'scroll') {
      drag.current = null;
      setDragging(false);
      setPull(0);
      return;
    }
    const dy = e.clientY - d.startY;
    const dx = Math.abs(e.clientX - d.startX) * 0.6;
    if (Math.max(dy, dx) >= TEAR_DISTANCE) {
      tear();
    } else {
      drag.current = null;
      setDragging(false);
      setPull(0);
    }
  };

  const onStubKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (torn) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      tear();
    }
  };

  const peel = Math.min(1, pull / MAX_PULL);

  const stubStyle: CSSProperties = torn
    ? {
        // freed stub drops down and away, tilting toward the side it was
        // peeled from — the same fall as before, only side-aware now
        transform: `translate(${side * 22}%, 130%) rotate(${side * 16}deg)`,
        opacity: 0,
        transition: reducedMotion
          ? 'none'
          : 'transform 720ms cubic-bezier(0.5, 0, 0.9, 0.4), opacity 500ms ease-in 220ms',
        pointerEvents: 'none',
      }
    : {
        // Peel downward: the grabbed corner folds away from the seam and
        // drops, so the paper reads as coming off and falling — never
        // flipping up over the top. The tilt pivots on the grabbed side.
        transformOrigin: side < 0 ? '0% 0%' : '100% 0%',
        transform: `perspective(900px) translateY(${(pull * 0.42).toFixed(2)}px) rotateX(${(pull * 0.2).toFixed(2)}deg) rotateZ(${(side * pull * 0.05).toFixed(2)}deg)`,
        transition: dragging || reducedMotion ? 'none' : 'transform 460ms cubic-bezier(0.18, 0.85, 0.2, 1)',
      };

  return (
    <div className={`w-full max-w-[560px] ${className}`}>
      <div
        className="relative"
        style={{ perspective: '1100px', filter: 'drop-shadow(0 18px 28px rgba(63,63,70,0.14))' }}
        onPointerMove={onRootMove}
        onPointerLeave={onRootLeave}
      >
        <div
          ref={ticketRef}
          className="relative transition-transform duration-300 ease-out motion-reduce:transition-none"
          style={{ transformStyle: 'flat' }}
        >
          {/* artwork panel */}
          <div
            className="relative flex flex-col justify-between overflow-hidden rounded-t-2xl bg-gradient-to-br from-[#52525b] to-[#3f3f46] px-6 pt-6 pb-7 text-white sm:px-8 sm:pt-7 dark:from-zinc-700 dark:to-zinc-800 dark:text-zinc-100"
            style={{ minHeight: bodyMinHeight, ...edgeMask('bottom') }}
          >
            {children}
          </div>

          {/* stub */}
          <div
            role="button"
            tabIndex={torn ? -1 : 0}
            aria-label={stubLabel}
            aria-disabled={torn}
            onPointerDown={onStubDown}
            onPointerMove={onStubMove}
            onPointerUp={onStubUp}
            onPointerCancel={() => {
              drag.current = null;
              setDragging(false);
              setPull(0);
            }}
            onKeyDown={onStubKey}
            className="relative flex touch-none cursor-grab items-center justify-between rounded-b-2xl bg-[#3f3f46] px-6 text-white outline-none select-none focus-visible:ring-2 focus-visible:ring-[#71717a] active:cursor-grabbing sm:px-8 dark:bg-zinc-800 dark:text-zinc-100"
            style={{ height: stubHeight, ...edgeMask('top'), ...stubStyle }}
          >
            {/* peel shading: a dark crease where the paper leaves the seam,
                a lit free edge where the curl catches light */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-b-2xl"
              style={{
                background: 'linear-gradient(to bottom, rgba(0,0,0,0.34), rgba(0,0,0,0) 46%)',
                opacity: peel * 0.95,
                transition: dragging ? 'none' : 'opacity 360ms ease',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-b-2xl"
              style={{
                background: 'linear-gradient(to top, rgba(255,255,255,0.26), rgba(255,255,255,0) 34%)',
                opacity: peel,
                transition: dragging ? 'none' : 'opacity 360ms ease',
              }}
            />
            {stub}
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between font-[var(--font-mono)] text-[10px] tracking-[0.18em] text-[#71717a] uppercase dark:text-zinc-500">
        <span>{torn ? 'Stub torn off' : 'Pull the stub down to tear it'}</span>
        {torn && (
          <button
            type="button"
            onClick={() => setTorn(false)}
            className="rounded-full border border-[#71717a]/30 px-3 py-1 text-[#3f3f46] transition-colors hover:bg-[#71717a]/10 focus-visible:ring-2 focus-visible:ring-[#71717a] focus-visible:outline-none dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Restore stub
          </button>
        )}
      </div>
    </div>
  );
}

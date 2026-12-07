import { useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, KeyboardEvent as ReactKeyboardEvent } from 'react';
import { FileDown, GripHorizontal, ImageDown, LoaderCircle } from 'lucide-react';
import { RESUME } from '../../data/about';
import { downloadBlob, downloadFile } from '../../utils/download';
import { renderResumeImage } from '../../utils/resumeImage';

type Target = 'pdf' | 'png';

const KNOB_SIZE = 56;
const EDGE_GAP = 6;
const THRESHOLD = 0.42;
const KEY_STEP = 40;

/**
 * Resume control. Drag the knob left to pull down the PDF, right to render a
 * PNG of the same document; the two end labels are also plain buttons, so the
 * action stays reachable without the gesture.
 */
export default function ResumeDragControl() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLButtonElement | null>(null);

  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [armed, setArmed] = useState<Target | null>(null);
  const [busy, setBusy] = useState<Target | null>(null);

  const drag = useRef({ pointerId: -1, startX: 0, active: false });

  const maxOffset = () => {
    const track = trackRef.current;
    if (!track) return 0;
    return Math.max(0, track.clientWidth / 2 - KNOB_SIZE / 2 - EDGE_GAP);
  };

  const clamp = (value: number) => Math.max(-maxOffset(), Math.min(maxOffset(), value));

  const describe = (value: number) => {
    const threshold = maxOffset() * THRESHOLD;
    if (value <= -threshold) return 'pdf';
    if (value >= threshold) return 'png';
    return null;
  };

  const fire = (target: Target) => {
    if (busy) return;
    setBusy(target);

    if (target === 'pdf') {
      downloadFile(RESUME.pdfUrl, RESUME.pdfFilename);
    } else {
      void renderResumeImage().then((blob) => {
        if (blob) downloadBlob(blob, RESUME.imageFilename);
      });
    }

    window.setTimeout(() => setBusy(null), 1100);
  };

  const release = (value: number) => {
    const target = describe(value);
    setDragging(false);
    setOffset(0);
    setArmed(null);
    if (target) fire(target);
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const target = e.target as HTMLElement;
    const knob = knobRef.current;
    const onKnob = knob !== null && target.closest('button') === knob;
    if (target.closest('button') && !onKnob) return;

    drag.current = { pointerId: e.pointerId, startX: e.clientX, active: true };
    setDragging(true);
    setArmed(describe(0));
    try {
      trackRef.current?.setPointerCapture?.(e.pointerId);
    } catch {
      /* synthetic pointers have no capture */
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current.active || e.pointerId !== drag.current.pointerId) return;
    const value = clamp(e.clientX - drag.current.startX);
    setOffset(value);
    setArmed(describe(value));
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== drag.current.pointerId) return;
    drag.current.active = false;
    drag.current.pointerId = -1;
    try {
      trackRef.current?.releasePointerCapture?.(e.pointerId);
    } catch {
      /* already released */
    }
    release(offset);
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const delta = e.key === 'ArrowLeft' ? -KEY_STEP : KEY_STEP;
      const value = clamp(offset + delta);
      setOffset(value);
      setArmed(describe(value));
      return;
    }

    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const target = describe(offset);
      if (target) fire(target);
      return;
    }

    if (e.key === 'Escape') {
      setOffset(0);
      setArmed(null);
    }
  };

  const leftActive = armed === 'pdf';
  const rightActive = armed === 'png';

  const status = busy
    ? busy === 'pdf'
      ? 'Downloading PDF…'
      : 'Rendering PNG…'
    : 'Drag the knob — left for PDF, right for image';

  return (
    <div className="w-full">
      <div
        ref={trackRef}
        role="group"
        aria-label="Resume download control"
        className="relative h-[72px] w-full touch-pan-y overflow-hidden rounded-full border border-[#71717a]/30 bg-white/60 backdrop-blur-md select-none dark:border-[#71717a]/35 dark:bg-[#09090b]/60"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {/* direction fills */}
        <span
          aria-hidden="true"
          className="absolute top-0 left-0 h-full rounded-l-full bg-[#3f3f46]/[0.07] transition-[width] duration-75 dark:bg-zinc-100/[0.07]"
          style={{ width: Math.max(0, -offset) }}
        />
        <span
          aria-hidden="true"
          className="absolute top-0 right-0 h-full rounded-r-full bg-[#3f3f46]/[0.07] transition-[width] duration-75 dark:bg-zinc-100/[0.07]"
          style={{ width: Math.max(0, offset) }}
        />

        {/* centre seam */}
        <span
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 h-6 w-px -translate-x-1/2 -translate-y-1/2 bg-[#71717a]/25 dark:bg-zinc-600/40"
        />

        {/* end actions */}
        <button
          type="button"
          onClick={() => fire('pdf')}
          className={`absolute inset-y-0 left-0 flex w-1/2 items-center gap-2 rounded-l-full pr-10 pl-5 font-[var(--font-mono)] text-[10px] font-medium tracking-[0.18em] transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#71717a] sm:pl-6 ${
            leftActive
              ? 'text-[#3f3f46] dark:text-zinc-100'
              : 'text-[#71717a]/80 hover:text-[#3f3f46] dark:text-zinc-500 dark:hover:text-zinc-300'
          }`}
        >
          <FileDown className="h-3.5 w-3.5 shrink-0" />
          <span>PDF</span>
        </button>

        <button
          type="button"
          onClick={() => fire('png')}
          className={`absolute inset-y-0 right-0 flex w-1/2 items-center justify-end gap-2 rounded-r-full pr-5 pl-10 font-[var(--font-mono)] text-[10px] font-medium tracking-[0.18em] transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#71717a] sm:pr-6 ${
            rightActive
              ? 'text-[#3f3f46] dark:text-zinc-100'
              : 'text-[#71717a]/80 hover:text-[#3f3f46] dark:text-zinc-500 dark:hover:text-zinc-300'
          }`}
        >
          <span>PNG</span>
          <ImageDown className="h-3.5 w-3.5 shrink-0" />
        </button>

        {/* knob */}
        <button
          ref={knobRef}
          type="button"
          aria-label="Resume download knob. Drag left for the PDF, right for the image, or use the arrow keys."
          onKeyDown={onKeyDown}
          className="absolute top-1/2 left-1/2 flex h-14 w-14 items-center justify-center rounded-full border border-white/50 bg-[#3f3f46] text-white shadow-[0_8px_20px_rgba(63,63,70,0.30)] transition-[transform,background-color] duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#71717a] focus-visible:ring-offset-2 dark:border-black/10 dark:bg-zinc-100 dark:text-[#09090b]"
          style={{
            touchAction: 'none',
            transform: `translate(calc(-50% + ${offset}px), -50%) scale(${
              armed ? 1.08 : 1
            })`,
            transitionProperty: dragging ? 'none' : 'transform, background-color',
          }}
        >
          {busy ? (
            <LoaderCircle className="h-5 w-5 animate-spin" />
          ) : leftActive ? (
            <FileDown className="h-5 w-5" />
          ) : rightActive ? (
            <ImageDown className="h-5 w-5" />
          ) : (
            <GripHorizontal className="h-5 w-5" />
          )}
        </button>
      </div>

      <p
        aria-live="polite"
        className="mt-3 text-center font-[var(--font-mono)] text-[11px] tracking-[0.08em] text-[#71717a] dark:text-zinc-500"
      >
        {status}
      </p>
    </div>
  );
}

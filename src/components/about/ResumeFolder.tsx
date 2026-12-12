import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { CircleStar, Download, FileDown, ImageDown, LoaderCircle, X } from 'lucide-react';
import { PROFILE } from '../../data/profile';
import { RESUME } from '../../data/about';
import { downloadFile } from '../../utils/download';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';

const MAX_TILT = 5;

/**
 * Resume folder. A graphite folder with the CV sheet peeking out: hover lifts
 * the sheet, click opens the full reader. Every colour comes from the site
 * palette (graphite, zinc, white).
 */
export default function ResumeFolder() {
  const reducedMotion = usePrefersReducedMotion();
  const [reading, setReading] = useState(false);
  const tiltRef = useRef<HTMLDivElement | null>(null);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== 'mouse' || !tiltRef.current) return;
    const rect = tiltRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    tiltRef.current.style.transform = `rotateX(${(-ny * MAX_TILT).toFixed(2)}deg) rotateY(${(nx * MAX_TILT).toFixed(2)}deg)`;
  };

  const onLeave = () => {
    if (tiltRef.current) tiltRef.current.style.transform = 'rotateX(0deg) rotateY(0deg)';
  };

  return (
    <>
      <div
        className="group relative mx-auto w-full max-w-[360px] sm:max-w-[400px] xl:max-w-[430px]"
        style={{ perspective: '1600px' }}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
      >
        <div
          ref={tiltRef}
          className="relative aspect-[4/3.35] transition-transform duration-300 ease-out motion-reduce:transition-none"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* folder back + tab */}
          <div className="absolute inset-x-0 top-[14%] bottom-[4%] rounded-[22px] bg-gradient-to-b from-[#52525b] to-[#3f3f46] shadow-[0_34px_60px_-24px_rgba(63,63,70,0.6)] dark:from-zinc-700 dark:to-zinc-800">
            <div className="absolute -top-[9%] left-5 h-[13%] w-[44%] rounded-t-[18px] bg-[#52525b] dark:bg-zinc-700" />
            <div className="absolute inset-x-4 top-2 h-4 rounded-full bg-black/20 blur-md" />
          </div>

          {/* CV sheet (opens the reader) */}
          <button
            type="button"
            onClick={() => setReading(true)}
            aria-label="Open the full resume"
            className="absolute inset-x-[9%] top-[2%] h-[86%] cursor-pointer overflow-hidden rounded-[10px] bg-white text-left text-[#3f3f46] shadow-[0_20px_40px_-18px_rgba(9,9,11,0.5)] ring-1 ring-black/5 outline-none transition-transform duration-500 ease-out group-hover:-translate-y-[6%] group-focus-within:-translate-y-[6%] focus-visible:ring-2 focus-visible:ring-[#71717a] focus-visible:ring-offset-2 focus-visible:ring-offset-white motion-reduce:transition-none dark:focus-visible:ring-offset-[#09090b]"
          >
            <MiniResume />
          </button>

          {/* folder front flap */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[64%] rounded-[22px] bg-gradient-to-b from-[#4a4a52] to-[#3f3f46] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] dark:from-zinc-700 dark:to-zinc-800">
            <div className="absolute inset-x-6 top-0 h-px rounded-full bg-white/15" />

            <div className="flex h-full flex-col justify-between px-6 pt-5 pb-6 sm:px-7">
              <div className="flex items-center justify-between gap-3">
                <span className="truncate font-[var(--font-mono)] text-[11px] tracking-[0.18em] text-white/65 uppercase">
                  Curriculum vitae · 2026
                </span>
                <CircleStar
                  className="h-6 w-6 shrink-0 text-white/80"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              </div>

              <div className="flex items-end justify-between gap-4">
                <div className="min-w-0">
                  <p className="truncate font-[var(--font-display)] text-lg font-bold tracking-tight text-white sm:text-xl">
                    {PROFILE.name}
                  </p>
                  <p className="mt-1 font-[var(--font-mono)] text-[9px] tracking-[0.18em] text-white/55 uppercase">
                    {PROFILE.location}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-white/25 px-3 py-1.5 font-[var(--font-mono)] text-[10px] font-medium tracking-[0.22em] text-white/80 uppercase">
                  PDF · 2026
                </span>
              </div>
            </div>
          </div>
        </div>

        <p className="absolute inset-x-0 -bottom-7 text-center font-[var(--font-mono)] text-[10px] tracking-[0.2em] text-[#71717a] uppercase dark:text-zinc-500">
          Click the folder to open the full resume
        </p>
      </div>

      {reading && <ResumeReader onClose={() => setReading(false)} />}
    </>
  );
}

function MiniLabel({ children, className = '' }: { children: string; className?: string }) {
  return (
    <p
      className={`font-[var(--font-mono)] text-[6px] font-medium tracking-[0.16em] text-[#71717a] uppercase ${className}`}
    >
      {children}
    </p>
  );
}

function MiniResume() {
  return (
    <div className="flex h-full flex-col px-4 pt-4 pb-3 sm:px-5 sm:pt-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-[var(--font-display)] text-[13px] leading-none font-bold tracking-tight sm:text-[15px]">
            {PROFILE.name}
          </p>
          <p className="mt-1 font-[var(--font-mono)] text-[6.5px] tracking-[0.14em] text-[#71717a] uppercase">
            Software Developer
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-[#71717a]/30 px-1.5 py-0.5 font-[var(--font-mono)] text-[6px] tracking-[0.12em] text-[#71717a] uppercase">
          CV
        </span>
      </div>

      <p className="mt-2 font-[var(--font-mono)] text-[6.5px] text-[#71717a]">
        Chennai, IN · sivaprakash.profile@gmail.com
      </p>

      <div className="mt-2 h-px w-full bg-[#71717a]/25" />

      <div className="mt-2 grid flex-1 grid-cols-[36%_1fr] gap-2.5 overflow-hidden">
        <div className="min-w-0">
          <MiniLabel>Education</MiniLabel>
          <p className="mt-1 text-[7px] leading-tight font-semibold">AIHT, Chennai</p>
          <p className="text-[6.5px] leading-snug text-[#71717a]">B.E. CSE · 2023–27</p>
          <p className="text-[6.5px] leading-snug text-[#71717a]">CGPA 8.12 / 10</p>

          <MiniLabel className="mt-2.5">Skills</MiniLabel>
          <p className="mt-1 text-[6.5px] leading-[1.55] text-[#71717a]">
            Java · Spring Boot · React · TypeScript · Python · Flutter · PostgreSQL
          </p>
        </div>

        <div className="min-w-0">
          <MiniLabel>Experience</MiniLabel>
          {[
            ['Dvein Innovation', 'Java Full-Stack Intern'],
            ['MotionCut', 'Web Development Intern'],
          ].map(([org, role]) => (
            <div key={org} className="mt-1">
              <p className="truncate text-[7px] leading-tight font-semibold">{org}</p>
              <p className="text-[6.5px] leading-snug text-[#71717a]">{role}</p>
            </div>
          ))}

          <MiniLabel className="mt-2.5">Selected Projects</MiniLabel>
          {['Keymontr · Secret leak detection', 'ZenXChat · AI workspace', 'CrashPulse · Emergency response'].map(
            (project) => (
              <p key={project} className="mt-0.5 truncate text-[6.5px] leading-snug text-[#71717a]">
                {project}
              </p>
            ),
          )}
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between border-t border-[#71717a]/20 pt-1.5 font-[var(--font-mono)] text-[6px] text-[#71717a]">
        <span>github.com/CoreCoderX</span>
        <span>01 / 01</span>
      </div>
    </div>
  );
}

function ResumeReader({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const [busy, setBusy] = useState<'pdf' | 'jpg' | null>(null);
  // Mobile browsers refuse to render PDFs inside an iframe (they show an
  // "Open" download prompt instead), so touch devices default to the
  // JPG image view; the PDF stays one tap away.
  const [view, setView] = useState<'pdf' | 'jpg'>(() =>
    typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches ? 'jpg' : 'pdf',
  );

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const savePdf = () => {
    if (busy) return;
    setBusy('pdf');
    downloadFile(RESUME.pdfUrl, RESUME.pdfFilename);
    window.setTimeout(() => setBusy(null), 900);
  };

  const saveJpg = () => {
    if (busy) return;
    setBusy('jpg');
    downloadFile(RESUME.imageUrl, RESUME.imageFilename);
    window.setTimeout(() => setBusy(null), 900);
  };

  const actionClass =
    'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 font-[var(--font-mono)] text-[9px] tracking-[0.12em] uppercase transition-colors focus-visible:ring-2 focus-visible:ring-[#71717a] focus-visible:outline-none disabled:opacity-60 sm:gap-2 sm:px-3 sm:text-[10px] sm:tracking-[0.16em]';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${PROFILE.name} — resume`}
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-8"
    >
      <button
        type="button"
        aria-label="Close resume"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-[#09090b]/70 backdrop-blur-sm"
      />

      <div className="relative flex h-[min(88vh,1100px)] w-full max-w-[1040px] flex-col overflow-hidden rounded-2xl border border-[#71717a]/30 bg-white shadow-2xl dark:border-zinc-700 dark:bg-[#09090b]">
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-[#71717a]/20 px-3 py-3 sm:gap-3 sm:px-5 dark:border-zinc-800">
          <div className="min-w-0 flex-1">
            <p className="truncate font-[var(--font-mono)] text-[9px] tracking-[0.1em] text-[#3f3f46] uppercase sm:text-[11px] sm:tracking-[0.2em] dark:text-zinc-300">
              <span className="sm:hidden">{PROFILE.name}</span>
              <span className="hidden sm:inline">{PROFILE.name} · Resume</span>
            </p>
            <p className="mt-0.5 truncate font-[var(--font-mono)] text-[9px] tracking-[0.14em] text-[#71717a] uppercase dark:text-zinc-500">
              <span className="sm:hidden">Resume · 2026</span>
              <span className="hidden sm:inline">Curriculum vitae · 2026</span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div className="flex shrink-0 items-center rounded-full border border-[#71717a]/30 p-0.5 dark:border-zinc-700" role="group" aria-label="Resume format">
              <button
                type="button"
                onClick={() => setView('jpg')}
                aria-pressed={view === 'jpg'}
                className={`${actionClass} ${
                  view === 'jpg'
                    ? 'bg-[#3f3f46] text-white hover:bg-[#27272a] dark:bg-zinc-100 dark:text-[#09090b] dark:hover:bg-white'
                    : 'text-[#3f3f46] hover:bg-[#71717a]/10 dark:text-zinc-200 dark:hover:bg-zinc-800'
                }`}
              >
                <ImageDown className="h-3.5 w-3.5" />
                JPG
              </button>
              <button
                type="button"
                onClick={() => setView('pdf')}
                aria-pressed={view === 'pdf'}
                className={`${actionClass} ${
                  view === 'pdf'
                    ? 'bg-[#3f3f46] text-white hover:bg-[#27272a] dark:bg-zinc-100 dark:text-[#09090b] dark:hover:bg-white'
                    : 'text-[#3f3f46] hover:bg-[#71717a]/10 dark:text-zinc-200 dark:hover:bg-zinc-800'
                }`}
              >
                <FileDown className="h-3.5 w-3.5" />
                PDF
              </button>
            </div>
            <button
              type="button"
              onClick={view === 'pdf' ? savePdf : saveJpg}
              disabled={busy !== null}
              aria-label={`Download resume (${view.toUpperCase()})`}
              title={`Download resume (${view.toUpperCase()})`}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#3f3f46] transition-colors hover:bg-[#71717a]/10 focus-visible:ring-2 focus-visible:ring-[#71717a] focus-visible:outline-none disabled:opacity-60 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            </button>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close resume"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#3f3f46] transition-colors hover:bg-[#71717a]/10 focus-visible:ring-2 focus-visible:ring-[#71717a] focus-visible:outline-none dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {view === 'jpg' ? (
          <div className="flex min-h-0 flex-1 overflow-auto bg-zinc-100 dark:bg-zinc-950">
            <img
              src={RESUME.imageUrl}
              alt={`${PROFILE.name} resume`}
              className="m-auto h-auto max-w-none shrink-0 shadow-[0_10px_40px_rgba(0,0,0,0.18)]"
              style={{ width: 'min(720px, 150vw)' }}
              decoding="async"
            />
          </div>
        ) : (
          <iframe
            title={`${PROFILE.name} resume (PDF)`}
            src={`${RESUME.pdfUrl}#view=FitH`}
            className="min-h-0 w-full flex-1 bg-white"
          />
        )}
      </div>
    </div>,
    document.body,
  );
}

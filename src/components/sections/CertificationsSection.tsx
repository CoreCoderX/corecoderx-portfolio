import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import SectionHeading from './SectionHeading';
import CertTriPanel from '../certifications/CertTriPanel';
import { CERTIFICATES } from '../../data/certifications';
import AeroShards from '../reactbits/AeroShards';
import { useTheme } from '../../context/ThemeContext';
import { GRAPHITE_COLORS } from '../../data/profile';
import useBlockHorizontalSwipe from '../../hooks/useBlockHorizontalSwipe';

/* ------------------------------------------------------------------ */
/* Certifications — the certificate strip                              */
/*                                                                     */
/* A normal (scroll-friendly) section: centered "Certifications" title, */
/* then the tri-panel slider — the middle card opens into the           */
/* certificate's story, side cards peek as pictures. Clicking a card    */
/* (or its "View certificate" pill) opens the fullscreen viewer.        */
/* ------------------------------------------------------------------ */

export default function CertificationsSection() {
  const { isDark } = useTheme();
  const [bgFailed, setBgFailed] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  // the panel the certificate opened from: the viewer grows out of it
  const [origin, setOrigin] = useState<HTMLElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  // a horizontal swipe here pages the strip — it must never hand the
  // gesture to the browser's back / forward navigation
  useBlockHorizontalSwipe(sectionRef);

  const openViewer = (i: number, from?: HTMLElement | null) => {
    setOrigin(from ?? null);
    setClosing(false);
    setOpen(i);
  };
  const step = (d: number) => {
    setOrigin(null); // stepping inside the viewer does not fly from a panel
    setClosing(false);
    setOpen((i) => ((i ?? 0) + d + CERTIFICATES.length) % CERTIFICATES.length);
  };

  /* fullscreen viewer: Esc + arrows + scroll lock */
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setClosing(true);
      if (e.key === 'ArrowRight') {
        setOrigin(null);
        setOpen((i) => ((i ?? 0) + 1) % CERTIFICATES.length);
      }
      if (e.key === 'ArrowLeft') {
        setOrigin(null);
        setOpen((i) => ((i ?? 0) + CERTIFICATES.length - 1) % CERTIFICATES.length);
      }
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <section
      ref={sectionRef}
      id="certifications"
      aria-label="Certifications"
      className="relative w-full overflow-clip bg-white text-[#3f3f46] transition-colors duration-300 dark:bg-[#09090b] dark:text-zinc-100"
    >
      {/* background: same AeroShards plus-marker field as the other stages */}
      {!bgFailed && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 opacity-70 dark:opacity-90">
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

      <div className="relative z-10 flex w-full flex-col pt-[12vh] pb-[13vh] sm:pt-[13vh] lg:pt-[14vh] lg:pb-[16vh]">
        {/* header — centered, like the other section titles */}
        <header className="mx-auto w-full max-w-[1760px] px-5 text-center sm:px-8">
          <SectionHeading title="Certifications" centered />
          <p className="mx-auto mt-5 max-w-[52ch] text-[15px] leading-[1.6] text-[#71717a] sm:text-base dark:text-zinc-400">
            Somewhere between the hackathon coffee and the workshop handouts, these happened.
            Ten sheets of very official paper — click any one to read the fine print.
          </p>
        </header>

        {/* the tri-panel slider */}
        <div className="mt-10 sm:mt-12">
          <CertTriPanel
            items={CERTIFICATES.map((c) => ({
              image: c.src,
              title: c.title,
              category: c.meta,
              year: c.year,
              text: c.text,
            }))}
            onSelect={openViewer}
          />
        </div>
      </div>

      <Viewer
        index={open}
        origin={origin}
        closing={closing}
        onRequestClose={() => setClosing(true)}
        onClosed={() => {
          setOpen(null);
          setClosing(false);
        }}
        onStep={step}
      />
    </section>
  );
}

/* Fullscreen certificate viewer — the sheet grows out of its panel. */
function Viewer({
  index,
  origin,
  closing,
  onRequestClose,
  onClosed,
  onStep,
}: {
  index: number | null;
  origin: HTMLElement | null;
  closing: boolean;
  onRequestClose: () => void;
  onClosed: () => void;
  onStep: (d: number) => void;
}) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [reduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  /* opening: the certificate comes out of its panel */
  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame || index === null) return;
    const from = origin ? origin.getBoundingClientRect() : null;
    if (!from || reduced) {
      frame.style.transition = 'none';
      frame.style.transform = 'none';
      frame.style.opacity = '1';
      return;
    }
    const to = frame.getBoundingClientRect();
    const dx = from.left - to.left, dy = from.top - to.top;
    const sx = from.width / to.width, sy = from.height / to.height;
    frame.style.transition = 'none';
    frame.style.transformOrigin = 'top left';
    frame.style.transform = `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;
    frame.style.opacity = '0.75';
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        frame.style.transition = 'transform 560ms cubic-bezier(0.16, 1, 0.3, 1), opacity 320ms ease';
        frame.style.transform = 'none';
        frame.style.opacity = '1';
      }),
    );
    return () => cancelAnimationFrame(id);
  }, [index, origin, reduced]);

  /* closing: it folds back into the panel */
  useEffect(() => {
    if (!closing || index === null) return;
    const frame = frameRef.current;
    const from = origin ? origin.getBoundingClientRect() : null;
    if (!frame || !from || reduced) {
      onClosed();
      return;
    }
    const to = frame.getBoundingClientRect();
    const dx = from.left - to.left, dy = from.top - to.top;
    const sx = from.width / to.width, sy = from.height / to.height;
    frame.style.transition = 'transform 420ms cubic-bezier(0.4, 0, 0.2, 1), opacity 300ms ease';
    frame.style.transform = `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;
    frame.style.opacity = '0';
    const t = window.setTimeout(onClosed, 380);
    return () => clearTimeout(t);
    // runs on the close request only; the callbacks are stable enough here
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closing]);

  if (index === null) return null;
  const cert = CERTIFICATES[index];
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={cert.title}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#09090b]/92 px-4 backdrop-blur-md sm:px-8"
      style={{ opacity: closing ? 0 : 1, transition: 'opacity 320ms ease' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onRequestClose();
      }}
    >
      <style>{`
        .cert-cap-in { animation: cert-cap-in 320ms ease 320ms both }
        @keyframes cert-cap-in { from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: none } }
      `}</style>
      <button
        type="button"
        aria-label="Close"
        onClick={onRequestClose}
        className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full border border-zinc-700 text-zinc-300 transition-colors hover:bg-zinc-800 sm:top-6 sm:right-6"
      >
        <X className="h-5 w-5" />
      </button>

      <button
        type="button"
        aria-label="Previous certificate"
        onClick={() => onStep(-1)}
        className="absolute left-2 flex h-11 w-11 items-center justify-center rounded-full border border-zinc-700 text-zinc-300 transition-colors hover:bg-zinc-800 sm:left-6"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        aria-label="Next certificate"
        onClick={() => onStep(1)}
        className="absolute right-2 flex h-11 w-11 items-center justify-center rounded-full border border-zinc-700 text-zinc-300 transition-colors hover:bg-zinc-800 sm:right-6"
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      <figure className="flex max-h-full w-full max-w-3xl flex-col items-center">
        <div
          ref={frameRef}
          className="rounded-2xl border border-[#71717a]/30 bg-white p-2 shadow-[0_30px_80px_rgba(0,0,0,0.5)] dark:bg-[#18181b]"
        >
          <img
            src={cert.src}
            alt={cert.alt}
            className="w-full rounded-xl object-contain"
            style={{ aspectRatio: '1600 / 1131', maxHeight: '72vh' }}
          />
        </div>
        <figcaption
          className={closing ? 'mt-4 text-center opacity-0 transition-opacity duration-300' : 'cert-cap-in mt-4 text-center'}
        >
          <p className="text-base font-semibold tracking-tight text-zinc-100">{cert.title}</p>
          <p className="mt-1 font-[var(--font-mono)] text-[11px] tracking-[0.22em] text-zinc-400 uppercase">
            {cert.meta}
            {cert.year ? ` · ${cert.year}` : ''} · {String(index + 1).padStart(2, '0')} /{' '}
            {String(CERTIFICATES.length).padStart(2, '0')}
          </p>
        </figcaption>
      </figure>
    </div>
  );
}

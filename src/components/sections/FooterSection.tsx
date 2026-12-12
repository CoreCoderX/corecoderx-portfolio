import { useEffect, useRef } from 'react';
import TechText from '../reactbits/TechText';
import { GRAPHITE_COLORS, PROFILE } from '../../data/profile';
import useIsDesktop from '../../hooks/useIsDesktop';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';

/* ------------------------------------------------------------------ */
/* Footer — parallax reveal over the two-plate pine skyline.           */
/*                                                                     */
/* Fixed behind <main> (see App: <main> carries a bottom margin of    */
/* one viewport height), so the last scroll rolls the content away    */
/* and reveals the scene. Back plate, giant CoreCoderX wordmark, then */
/* front plate — the wordmark stands between the layers, its lower    */
/* edge crossed by the front treeline. Both plates share identical    */
/* geometry, so they land perfectly registered with no gaps.          */
/*                                                                     */
/* Parallax is applied by direct DOM transforms (no React state), so  */
/* scrolling never re-renders this tree — important on mobile, where  */
/* re-rendering the TechText canvas every scroll tick felt like ~1fps.*/
/*                                                                     */
/* No AeroShards field — just the floating "+" marks in the sky.      */
/* The wordmark is left-aligned, white in both themes (it sits over   */
/* the dark plates), and reacts only to the cursor (no auto-sweep).   */
/* ------------------------------------------------------------------ */

const LAYERS = {
  back: '/assets/parallax/layer2_back.png',
  front: '/assets/parallax/layer1_front.png',
} as const;

/* Deterministic scatter so the "+" field is stable between renders. */
function mulberry(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PLUS_MARKS = (() => {
  const rand = mulberry(20261212);
  return Array.from({ length: 26 }, (_, i) => ({
    id: i,
    left: 2 + rand() * 95,
    top: 3 + rand() * 22,
    size: 10 + rand() * 9,
    duration: 6 + rand() * 7,
    delay: -rand() * 10,
    opacity: 0.3 + rand() * 0.45,
  }));
})();

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

const YEAR = new Date().getFullYear();

export default function FooterSection() {
  const isDesktop = useIsDesktop(1024);
  const isMobile = !useIsDesktop(768);
  const reducedMotion = usePrefersReducedMotion();
  const backRef = useRef<HTMLImageElement | null>(null);
  const frontRef = useRef<HTMLImageElement | null>(null);
  const textRef = useRef<HTMLDivElement | null>(null);

  /* Parallax by direct DOM writes: reveal 0 while <main> fills the
     viewport, 1 once its bottom margin has scrolled clear. Plates and
     wordmark slide a few px into registration as it approaches 1.
     Plates are centred and sized by height (never object-cover), so
     wide screens don't slice the back treeline and portrait screens
     don't waste the stage on empty sky. */
  useEffect(() => {
    let raf = 0;
    const apply = () => {
      const main = document.getElementById('site-main');
      if (!main) return;
      const stageH = document.querySelector('footer')?.clientHeight || window.innerHeight * 0.5;
      const p = clamp01((window.innerHeight - main.getBoundingClientRect().bottom) / stageH);
      const inv = reducedMotion ? 0 : 1 - p;
      /* Desktop plates are centred and height-sized; mobile plates use
         normal cover sizing, nudged up toward the Contact break.
         The front plate rests a little higher on desktop, and its
         parallax travel is offset to match (-72px at rest). */
      if (backRef.current)
        backRef.current.style.transform = isDesktop
          ? `translate3d(-50%, calc(-50% + ${(-14 * inv).toFixed(1)}px), 0)`
          : `translate3d(0, ${(-160 - 14 * inv).toFixed(1)}px, 0)`;
      if (textRef.current)
        textRef.current.style.transform = `translate3d(0, ${(22 * inv).toFixed(1)}px, 0)`;
      if (frontRef.current)
        frontRef.current.style.transform = isDesktop
          ? `translate3d(-50%, calc(-50% + ${(54 * inv - 72).toFixed(1)}px), 0)`
          : `translate3d(0, ${(-160 + 54 * inv).toFixed(1)}px, 0)`;
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [isDesktop, reducedMotion]);

  /* Desktop: centred, height-sized plates (cover the stage at any
     aspect, never sliced). Mobile: normal full-width cover plates,
     nudged up a little toward the Contact break above. */
  const plateClass = isDesktop
    ? 'pointer-events-none absolute top-1/2 left-1/2 w-auto select-none'
    : 'pointer-events-none absolute inset-0 h-full w-full select-none';
  const plateStyle: React.CSSProperties = isDesktop
    ? { height: 'max(165%, 56.3vw)', transform: 'translate(-50%, -50%)' }
    : { height: '145%', objectFit: 'cover', objectPosition: '50% 68%', transform: 'translateY(-160px)' };

  return (
    <footer
      aria-label="Footer"
      className="fixed bottom-0 left-0 z-0 h-[50dvh] w-full overflow-hidden bg-white dark:bg-[#09090b]"
    >
      <style>{`
        @keyframes footer-plus-drift {
          from { transform: translate3d(0, -7px, 0); }
          to { transform: translate3d(3px, 9px, 0); }
        }
        .footer-plus {
          animation-name: footer-plus-drift;
          animation-timing-function: ease-in-out;
          animation-iteration-count: infinite;
          animation-direction: alternate;
        }
        @media (prefers-reduced-motion: reduce) {
          .footer-plus { animation: none; }
        }
      `}</style>

      {/* back plate — grey treelines over the open sky */}
      <img
        ref={backRef}
        src={LAYERS.back}
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        loading="lazy"
        fetchPriority="low"
        className={plateClass}
        style={plateStyle}
      />

      {/* floating "+" marks in the sky — the AeroShards motif, minus the
          shards (every other mark is desktop-only, to keep phones calm) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {PLUS_MARKS.map((m) => (
          <span
            key={m.id}
            className={`footer-plus absolute font-[var(--font-mono)] leading-none text-[#71717a] dark:text-zinc-400 ${
              m.id % 2 === 1 ? 'hidden sm:block' : ''
            }`}
            style={{
              left: `${m.left}%`,
              top: `${m.top}%`,
              fontSize: m.size,
              opacity: m.opacity,
              animationDuration: `${m.duration}s`,
              animationDelay: `${m.delay}s`,
            }}
          >
            +
          </span>
        ))}
      </div>

      {/* giant wordmark between the plates. Desktop: left-aligned.
          Mobile: centred and lower, still behind the front plate.
          White in both themes over the dark plates, with a soft
          drop-shadow so it stays defined against the bright sky.
          Cursor-only (no auto-sweep). */}
      <div
        ref={textRef}
        className="absolute inset-x-[14%] top-[20%] bottom-[30%] select-none lg:top-[28%] lg:right-[18%] lg:bottom-[18%] lg:left-[4%]"
        style={{ filter: 'drop-shadow(0 2px 10px rgba(63,63,70,0.45))' }}
        aria-hidden="true"
      >
        <TechText
          text="CoreCoderX"
          fontFamily="Space Grotesk, Inter, system-ui, sans-serif"
          fontWeight={700}
          fontSize={isDesktop ? 260 : 140}
          letterSpacing={-0.04}
          align={isMobile ? 'center' : 'left'}
          color={isMobile ? GRAPHITE_COLORS.secondary : '#f4f4f5'}
          accentColor="#a1a1aa"
          reveal="area"
          reach={180}
          softness={0.7}
          lineStyle="dashed"
          dashLength={4}
          dashGap={2}
          strokeWidth={1.5}
          specks={14}
          selection
          labels
          draggable={false}
          bounce={0.4}
          clickKick
          sweep={false}
          speed={0.95}
          intro="none"
          inset={8}
          className="h-full w-full"
        />
      </div>
      <h2 className="sr-only">CoreCoderX</h2>

      {/* front plate — pure-black pine silhouette */}
      <img
        ref={frontRef}
        src={LAYERS.front}
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        loading="lazy"
        fetchPriority="low"
        className={plateClass}
        style={plateStyle}
      />

      {/* minimal vignette grounding the bottom of the scene */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[40%] bg-gradient-to-t from-black/25 via-black/[0.06] to-transparent"
      />

      {/* built-with credit over the dark foreground, bottom-right */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-end pr-6 pb-6 text-right [text-shadow:0_1px_10px_rgba(0,0,0,0.55)] sm:pr-10 sm:pb-8">
        <div>
          <p className="font-[var(--font-mono)] text-[11px] font-medium tracking-[0.22em] text-zinc-200/90 uppercase">
            Built with obsession
          </p>
          <p className="mt-1.5 font-[var(--font-mono)] text-[9px] tracking-[0.08em] text-zinc-400/80 sm:text-[10px]">
            Designed &amp; Developed by Sivaprakash · {PROFILE.brand} @ {YEAR}
          </p>
        </div>
      </div>
    </footer>
  );
}

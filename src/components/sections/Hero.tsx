import { useEffect, useState } from 'react';
import { ArrowUpRight, Mail, Move } from 'lucide-react';
import AeroShards from '../reactbits/AeroShards';
import Lanyard from '../reactbits/Lanyard';
import TechText from '../reactbits/TechText';
import { useTheme } from '../../context/ThemeContext';
import { GRAPHITE_COLORS, PROFILE, SHARD_BACKDROP } from '../../data/profile';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';

function useIsDesktop(breakpoint = 1024) {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= breakpoint : true
  );

  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${breakpoint}px)`);
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [breakpoint]);

  return isDesktop;
}

export default function Hero() {
  const { isDark } = useTheme();
  const isDesktop = useIsDesktop(1024);
  const [bgFailed, setBgFailed] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const [entered, setEntered] = useState(false);
  // AeroShards + Lanyard mount immediately (behind the loader) and report
  // their first rendered frame via onReady; App holds the loader until
  // both have really drawn, so nothing compiles/pops after the reveal.
  const markPart = (part: string) =>
    window.dispatchEvent(new CustomEvent('ccx:part-ready', { detail: part }));
  // Badge mounts only after the shard field's first frame (or at once on
  // mobile, where shards never mount) — spreading the two heavy inits out
  // keeps the loader's own animation from stalling on one long task.
  const [shardsReady, setShardsReady] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 1024,
  );

  // Browser zoom multiplies devicePixelRatio (device pixels per CSS pixel),
  // so the ratio against the value we loaded with *is* the zoom level. The
  // badge's `size` is a fraction of the stage: at 100% zoom it must stay
  // exactly 0.64 (the normal look), and it scales down with the page when
  // the user zooms out instead of holding its physical size.
  const [baseDpr] = useState(() =>
    typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
  );
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    const update = () => setZoom((window.devicePixelRatio || 1) / baseDpr);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [baseDpr]);

  const desktopBadgeSize = Math.min(0.9, Math.max(0.15, 0.64 * zoom));

  useEffect(() => {
    if (reducedMotion) return;
    // Loader already skipped (repeat visit this session): enter at once.
    if (!document.getElementById('ccx-loader')) {
      let frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          setEntered(true);
        });
      });
      return () => cancelAnimationFrame(frame);
    }
    const onReady = () => {
      setEntered(true);
    };
    window.addEventListener('ccx:ready', onReady);
    // failsafe if the loader event somehow never fires
    const t = window.setTimeout(onReady, 4500);
    return () => {
      window.removeEventListener('ccx:ready', onReady);
      window.clearTimeout(t);
    };
  }, [reducedMotion]);

  // AeroShards intentionally does not mount below desktop (no WebGPU
  // background on phones/tablets) — signal its loader part immediately
  // so the loader never waits on a canvas that will never exist.
  useEffect(() => {
    if (!isDesktop) {
      window.dispatchEvent(new CustomEvent('ccx:part-ready', { detail: 'shards' }));
    }
  }, [isDesktop]);

  const shown = entered || reducedMotion;
  const enter = (base: string, delay = 0) => ({
    className: `${base} transition-[opacity,transform] duration-700 ease-out ${
      shown ? 'opacity-100' : 'translate-y-4 opacity-0'
    }`,
    style: { transitionDelay: `${delay}ms` },
  });

  const frontImage = isDark ? PROFILE.assets.idCard.frontDark : PROFILE.assets.idCard.frontLight;
  const backImage = isDark ? PROFILE.assets.idCard.backDark : PROFILE.assets.idCard.backLight;
  const strapImage = isDark ? PROFILE.assets.idCard.strapDark : PROFILE.assets.idCard.strapLight;
  const strapColor = isDark ? '#111111' : '#ffffff';

  return (
    <section
      id="top"
      className="relative flex min-h-[100svh] w-full flex-col overflow-hidden bg-white text-[#3f3f46] transition-colors duration-300 dark:bg-[#09090b] dark:text-zinc-100"
    >
      {/* Layer 1: React Bits AeroShards Background (Graphite Preset, Left Placement) */}
      {!bgFailed && isDesktop && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-90 dark:opacity-100"
        >
          <AeroShards
            {...SHARD_BACKDROP}
            placement="left"
            lightMode={!isDark}
            onError={() => {
              setBgFailed(true);
              markPart('shards');
              setShardsReady(true);
            }}
            onReady={() => {
              markPart('shards');
              setShardsReady(true);
            }}
          />
        </div>
      )}

      {/* Subtle readability gradient veil on desktop left side so TechText always stays razor crisp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-white/55 via-white/15 to-transparent dark:from-[#09090b]/55 dark:via-[#09090b]/15 dark:to-transparent"
      />

      {/* Layer 2 (Desktop): Full-bleed Interactive 3D Lanyard anchored to the right */}
      {isDesktop && shardsReady && (
        <div className="absolute inset-0 z-10">
          <Lanyard
            frontImage={frontImage}
            backImage={backImage}
            strapImage={strapImage}
            imageFit="contain"
            strapColor={strapColor}
            cardColor={GRAPHITE_COLORS.secondary}
            finish="metallic"
            metal="graphite"
            cornerRadius={0.25}
            anchor="right"
            size={desktopBadgeSize}
            strapLength={0.28}
            strapWidth={0.85}
            gravity={1}
            damping={0.5}
            elasticity={0.5}
            breeze={0.45}
            interactive
            intro
            onReady={() => markPart('lanyard')}
          />
        </div>
      )}

      {/* Layer 3: Hero Content */}
      <div className="pointer-events-none relative z-20 mx-auto flex w-full flex-1 flex-col justify-between px-5 pt-24 pb-8 sm:px-8 sm:pt-28 md:px-10 lg:justify-center lg:px-12 lg:py-24 xl:px-16 2xl:px-24">
        <div className="mx-auto flex w-full max-w-2xl flex-col items-center text-center lg:mx-0 lg:w-[52%] lg:max-w-4xl lg:items-start lg:text-left">
          {/* Subtle Kicker — the status pill above it is gone, so the
              wordmark block now leads the column. */}
          <p
            {...enter(
              'mb-1 font-[var(--font-mono)] text-xs font-medium tracking-[0.2em] uppercase text-[#71717a] sm:text-sm',
              90,
            )}
          >
            Hello, I&apos;m
          </p>

          {/* React Bits TechText Wordmark for Name */}
          <div {...enter('pointer-events-auto -my-3 w-full', 160)}>
            <h1 className="sr-only">{PROFILE.name}</h1>
            <TechText
              text={PROFILE.name}
              fontFamily="Space Grotesk, Inter, system-ui, sans-serif"
              fontWeight={700}
              fontSize={isDesktop ? 124 : 72}
              letterSpacing={-0.04}
              align={isDesktop ? 'left' : 'center'}
              color={isDark ? '#f4f4f5' : GRAPHITE_COLORS.primary}
              accentColor={GRAPHITE_COLORS.secondary}
              reveal="letter"
              reach={180}
              softness={0.7}
              lineStyle="dashed"
              dashLength={4}
              dashGap={2}
              strokeWidth={1.5}
              specks={14}
              selection
              labels
              draggable
              bounce={0.4}
              clickKick
              sweep
              speed={0.95}
              intro="metrics"
              introDuration={1.8}
              inset={2}
              className="h-[120px] sm:h-[150px] lg:h-[200px]"
            />
          </div>

          {/* Role & Career Mission */}
          <p
            {...enter(
              'mt-2 font-[var(--font-display)] text-base font-medium tracking-tight text-[#3f3f46] dark:text-zinc-200 sm:text-lg lg:text-xl',
              240,
            )}
          >
            {PROFILE.headline}
          </p>

          <p
            {...enter(
              'mt-3 max-w-lg text-sm leading-relaxed text-[#71717a] dark:text-zinc-400 sm:text-base',
              320,
            )}
          >
            {PROFILE.careerStatus}.
          </p>

          {/* Primary Graphite Action Buttons */}
          <div
            {...enter(
              'pointer-events-auto mt-7 flex flex-wrap items-center justify-center gap-3 sm:mt-8 lg:justify-start',
              400,
            )}
          >
            <a
              href={`mailto:${PROFILE.email}`}
              className="group inline-flex items-center gap-2 rounded-full bg-[#3f3f46] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#27272a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#71717a] focus-visible:ring-offset-2 dark:bg-zinc-100 dark:text-[#09090b] dark:hover:bg-white sm:px-6 sm:py-3"
            >
              <Mail className="h-4 w-4 transition-transform duration-200 group-hover:scale-105" />
              <span>Let&apos;s Connect</span>
            </a>

            <a
              href={PROFILE.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1.5 rounded-full border border-[#71717a]/40 bg-white/70 px-5 py-2.5 text-sm font-medium text-[#3f3f46] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#3f3f46] hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#71717a] dark:border-[#71717a]/45 dark:bg-[#09090b]/60 dark:text-zinc-200 dark:hover:border-zinc-300 dark:hover:bg-zinc-900 sm:px-6 sm:py-3"
            >
              <span>{PROFILE.githubShort}</span>
              <ArrowUpRight className="h-4 w-4 text-[#71717a] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 dark:text-zinc-400" />
            </a>
          </div>

          {/* Subtle Metadata Strip */}
          <div
            {...enter(
              'mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-[var(--font-mono)] text-xs text-[#71717a] dark:text-zinc-500 lg:mt-10 lg:justify-start',
              480,
            )}
          >
            <span>{PROFILE.institution}</span>
            <span aria-hidden="true" className="hidden sm:inline">
              /
            </span>
            <span>{PROFILE.location}</span>
          </div>
        </div>

        {/* Mobile & Tablet Stacked Interactive 3D Lanyard Stage */}
        {!isDesktop && (
          <div
            {...enter(
              'pointer-events-auto relative mt-6 flex w-full flex-col items-center',
              540,
            )}
          >
            <div className="h-[480px] w-full sm:h-[540px]">
              {shardsReady && (
              <Lanyard
                frontImage={frontImage}
                backImage={backImage}
                strapImage={strapImage}
                imageFit="contain"
                strapColor={strapColor}
                cardColor={GRAPHITE_COLORS.secondary}
                finish="metallic"
                metal="graphite"
                cornerRadius={0.25}
                anchor="center"
                size={0.72}
                strapLength={0.36}
                strapWidth={0.85}
                gravity={1}
                damping={0.5}
                elasticity={0.5}
                breeze={0.45}
                interactive
                intro
                onReady={() => markPart('lanyard')}
              />
              )}
            </div>

            <div className="mt-1 inline-flex items-center gap-1.5 font-[var(--font-mono)] text-[11px] tracking-wide text-[#71717a] dark:text-zinc-500">
              <Move className="h-3.5 w-3.5" />
              <span>Drag, throw or tap badge to flip</span>
            </div>
          </div>
        )}
      </div>

      {/* Subtle Desktop Lanyard Hint — centered cleanly below the right-anchored badge */}
      {isDesktop && (
        <div className="pointer-events-none absolute bottom-[9vh] left-[77%] z-20 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap font-[var(--font-mono)] text-[11px] tracking-wide text-[#71717a] dark:text-zinc-500">
          <Move className="h-3.5 w-3.5" />
          <span>Drag, throw or click badge to flip</span>
        </div>
      )}
    </section>
  );
}

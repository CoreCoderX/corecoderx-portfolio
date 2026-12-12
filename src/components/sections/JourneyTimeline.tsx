import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ChevronDown } from 'lucide-react';
import AeroShards from '../reactbits/AeroShards';
import TechText from '../reactbits/TechText';
import CircularText from '../journey/CircularText';
import JourneyScene from '../journey/JourneyScene';
import ExpertiseStage from './ExpertiseStage';
import { useTheme } from '../../context/ThemeContext';
import { GRAPHITE_COLORS } from '../../data/profile';
import { JOURNEY } from '../../data/journey';
import { EXPERTISE } from '../../data/expertise';

/* The camera reaches the Buffer Stop at 0.56 of the track (mirrors
   TRAVEL_END in JourneyScene); the remaining 44% is the Expertise dial.
   Each discipline detent spans 0.30/10 of the 1500vh track (~42vh of
   scroll) — twice the travel it had before, so a flick with a little
   extra strength no longer skips one or two categories. */
const EXPERTISE_START = 0.56;
const EXPERTISE_CAT_START = 0.68;
const EXPERTISE_CAT_SPAN = 0.3;
const EXPERTISE_CAT_STEPS = EXPERTISE.length;
/* Extra travel past a detent boundary before the dial flips: a small
   overshoot settles back inside the current detent instead of skipping. */
const EXPERTISE_HYSTERESIS = 0.12;

/* ------------------------------------------------------------------ */
/* Small hooks                                                         */
/* ------------------------------------------------------------------ */

function useIsDesktop(breakpoint = 1024) {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= breakpoint : true,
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

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return reduced;
}

/* ------------------------------------------------------------------ */
/* Section                                                             */
/* ------------------------------------------------------------------ */

export default function JourneyTimeline() {
  const { isDark } = useTheme();
  const isDesktop = useIsDesktop(1024);
  const reducedMotion = usePrefersReducedMotion();

  const trackRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const fadeRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef(0);
  const startedRef = useRef(false);

  const [activeIndex, setActiveIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const [bgFailed, setBgFailed] = useState(false);
  // Mount the heading TechText only when it first scrolls into view, so
  // its metrics intro plays for the reader instead of unseen at load.
  const headingRef = useRef<HTMLDivElement | null>(null);
  const [headingInView, setHeadingInView] = useState(reducedMotion);
  useEffect(() => {
    const el = headingRef.current;
    if (!el || reducedMotion) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setHeadingInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.25, rootMargin: '0px 0px -6% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reducedMotion]);
  // Expertise takes over after the buffer pass: the title rises and lands,
  // then lifts away as the semicircular dial assembles at the bottom.
  const [expertise, setExpertise] = useState({ on: false, cat: -1, entrance: 0, content: 0 });

  /* --- scroll → progress ------------------------------------------ */
  useEffect(() => {
    let raf = 0;
    let catState = -1;
    let prevP = 0;
    let snapTimer = 0;
    let snapping = false;
    // Touch-fling clamp: a thumb swipe's momentum can carry several
    // detents on mobile. Remember the category where the touch began;
    // when the fling settles, land at most two detents away from it.
    let flingStartCat = -1;
    let flingTouch = false;
    // Finger-driven paging (coarse pointers): inside the dial zone a
    // touch drag steps one detent per ~72px of finger travel with the
    // native momentum suppressed — no overshoot, no snap-back, and the
    // response is immediate instead of arriving after the fling ends.
    let pagingTouch = false;
    let touchActive = false;
    let exitedTouch = false;
    let touchLastY = 0;
    let touchAcc = 0;

    /* Stable progress denominator: the stage's own height (a fixed
       viewport unit), NOT window.innerHeight — mobile browser bars
       showing/hiding change innerHeight mid-scroll, which made the
       dial's sensitivity jump around between gestures. */
    const stageTotal = (track: HTMLDivElement) => {
      const stageH = stageRef.current?.clientHeight || window.innerHeight;
      return track.getBoundingClientRect().height - stageH;
    };

    const update = () => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const total = stageTotal(track);
      const p = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
      progressRef.current = p;
      lastTotal = total;

      const isStarted = p > 0.02;
      if (isStarted !== startedRef.current) {
        startedRef.current = isStarted;
        setStarted(isStarted);
      }

      // The wash covers the frame as the camera clears the Buffer Stop. The
      // title rises through the middle, then scrolls up as the dial appears.
      // Discipline changes begin only after the wheel has settled.
      const entrance = Math.min(1, Math.max(0, (p - EXPERTISE_START) / 0.04));
      const content = Math.min(1, Math.max(0, (p - (EXPERTISE_START + 0.06)) / 0.06));
      const exOn = p > EXPERTISE_START;
      // Discrete discipline stops: the dial holds each category and rotates
      // only when the scroll passes the detent boundary by a hysteresis
      // margin, so momentum overshoot doesn't skip a category.
      const rawCat =
        p > EXPERTISE_CAT_START
          ? Math.min(
              EXPERTISE_CAT_STEPS - 1,
              Math.floor(((p - EXPERTISE_CAT_START) / EXPERTISE_CAT_SPAN) * EXPERTISE_CAT_STEPS),
            )
          : -1;
      const detent = EXPERTISE_CAT_SPAN / EXPERTISE_CAT_STEPS;
      if (rawCat === -1) {
        catState = -1;
      } else if (catState === -1) {
        // Entering the dial zone with momentum: land on the first detent
        // when the crossing was gradual (previous frame still before the
        // zone), instead of teleporting to wherever momentum reached.
        // A deliberate jump (dial click / scrollbar) keeps its target.
        const enteredGradually =
          prevP <= EXPERTISE_CAT_START && p < EXPERTISE_CAT_START + detent * 2.5;
        catState = enteredGradually ? 0 : rawCat;
      } else {
        const low = EXPERTISE_CAT_START + catState * detent - detent * EXPERTISE_HYSTERESIS;
        const high = EXPERTISE_CAT_START + (catState + 1) * detent + detent * EXPERTISE_HYSTERESIS;
        if (p < low || p > high) catState = rawCat;
      }
      prevP = p;
      const exCat = catState;
      setExpertise((prev) =>
        prev.on === exOn &&
        prev.cat === exCat &&
        Math.abs(prev.entrance - entrance) < 0.012 &&
        Math.abs(prev.content - content) < 0.012
          ? prev
          : { on: exOn, cat: exCat, entrance, content },
      );
    };

    /* Detent snap: when scrolling stops inside the dial zone, settle
       onto the current category's centre. Momentum overshoot that
       carried into the hysteresis margin (but not past it) gets pulled
       back to the detent it came from instead of resting between
       stops — the dial's resting position is the same every time. */
    const snapToDetent = () => {
      if (snapping || catState < 0) return;
      // Finger still down mid-drag: never snap (or reset paging state) —
      // a brief pause between moves must not kill the ongoing swipe.
      if (pagingTouch && touchActive) return;
      const track = trackRef.current;
      if (!track) return;
      const total = stageTotal(track);
      if (total <= 0) return;
      const p = Math.min(1, Math.max(0, -track.getBoundingClientRect().top / total));
      if (p <= EXPERTISE_CAT_START) return;
      // Past the last detent the reader is heading for the next section —
      // never snap them back into the dial; exiting stays one flick away.
      if (p > EXPERTISE_CAT_START + EXPERTISE_CAT_SPAN - 0.005) {
        flingTouch = false;
        flingStartCat = -1;
        return;
      }
      let targetCat = catState;
      if (flingTouch && flingStartCat >= 0 && !pagingTouch) {
        const nearest = Math.min(
          EXPERTISE_CAT_STEPS - 1,
          Math.max(0, Math.floor(((p - EXPERTISE_CAT_START) / EXPERTISE_CAT_SPAN) * EXPERTISE_CAT_STEPS)),
        );
        targetCat = Math.min(Math.max(nearest, flingStartCat - 2), flingStartCat + 2);
      }
      flingTouch = false;
      flingStartCat = -1;
      pagingTouch = false;
      const targetProgress =
        EXPERTISE_CAT_START + ((targetCat + 0.5) / EXPERTISE_CAT_STEPS) * EXPERTISE_CAT_SPAN;
      const delta = (targetProgress - p) * total;
      if (Math.abs(delta) < 3) return;
      snapping = true;
      window.scrollTo({
        top: window.scrollY + delta,
        behavior: reducedMotion ? 'instant' : 'smooth',
      });
      window.setTimeout(() => {
        snapping = false;
      }, 650);
    };

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
      window.clearTimeout(snapTimer);
      snapTimer = window.setTimeout(snapToDetent, 130);
    };

    const cancelSnap = () => {
      window.clearTimeout(snapTimer);
      if (snapping) {
        // Halt the in-flight snap animation immediately so the user's
        // next scroll responds at once instead of fighting it.
        snapping = false;
        window.scrollTo({ top: window.scrollY, behavior: 'instant' });
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      touchActive = true;
      exitedTouch = false;
      flingStartCat = catState;
      flingTouch = catState >= 0;
      cancelSnap();
      // Only page while still inside the dial proper — a touch that
      // begins past the last detent is already leaving for the next
      // section and must scroll natively, never re-enter the pager.
      let pNow = 0;
      const track = trackRef.current;
      if (track) {
        const total = stageTotal(track);
        if (total > 0) pNow = Math.min(1, Math.max(0, -track.getBoundingClientRect().top / total));
      }
      pagingTouch =
        catState >= 0 &&
        pNow <= EXPERTISE_CAT_START + EXPERTISE_CAT_SPAN - 0.005 &&
        window.matchMedia('(pointer: coarse)').matches &&
        e.touches.length === 1;
      if (pagingTouch) {
        touchLastY = e.touches[0].clientY;
        touchAcc = 0;
      }
    };

    const scrollToCatInstant = (cat: number) => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const trackTop = window.scrollY + rect.top;
      const total = stageTotal(track);
      const progress =
        cat < 0
          ? EXPERTISE_CAT_START - 0.02
          : cat >= EXPERTISE_CAT_STEPS
            ? EXPERTISE_CAT_START + EXPERTISE_CAT_SPAN + 0.012
            : EXPERTISE_CAT_START + ((cat + 0.5) / EXPERTISE_CAT_STEPS) * EXPERTISE_CAT_SPAN;
      window.scrollTo({ top: trackTop + total * progress, behavior: 'instant' });
    };

    const onTouchMove = (e: TouchEvent) => {
      const yNow = e.touches[0]?.clientY;
      if (yNow === undefined) return;
      if (exitedTouch) {
        // Already stepped out of the dial mid-touch: carry the rest of
        // this same finger movement 1:1 into the next section instead
        // of dead-ending the gesture at the exit detent.
        e.preventDefault();
        window.scrollTo({ top: window.scrollY + (touchLastY - yNow), behavior: 'instant' });
        touchLastY = yNow;
        return;
      }
      if (!pagingTouch) return;
      e.preventDefault();
      const y = yNow;
      touchAcc += touchLastY - y;
      touchLastY = y;
      const STEP_PX = 72;
      let next = catState;
      while (touchAcc >= STEP_PX) {
        touchAcc -= STEP_PX;
        if (next >= EXPERTISE_CAT_STEPS - 1) {
          // stepping past the last detent: exit toward the next section,
          // then keep carrying this same touch into it (exitedTouch)
          scrollToCatInstant(EXPERTISE_CAT_STEPS);
          pagingTouch = false;
          exitedTouch = true;
          break;
        }
        next += 1;
        scrollToCatInstant(next);
      }
      while (touchAcc <= -STEP_PX) {
        touchAcc += STEP_PX;
        if (next <= 0) {
          scrollToCatInstant(-1);
          pagingTouch = false;
          exitedTouch = true;
          break;
        }
        next -= 1;
        scrollToCatInstant(next);
      }
    };

    const onTouchEnd = () => {
      touchActive = false;
      pagingTouch = false;
      exitedTouch = false;
    };

    /* Viewport-height changes (entering fullscreen, browser bars
       showing/hiding, rotation) resize the 1500vh track, which would
       regress/advance progress at the same scrollY — mid-dial the wheel
       visibly collapses or jumps. On resize, re-anchor scrollY to the
       same progress fraction under the new track geometry. */
    let lastTotal = 0;
    const onResize = () => {
      const track = trackRef.current;
      if (track && !snapping) {
        const newTotal = stageTotal(track);
        const p = progressRef.current;
        if (lastTotal > 0 && Math.abs(newTotal - lastTotal) > 2 && p > 0 && p < 1) {
          const trackTop = window.scrollY + track.getBoundingClientRect().top;
          const target = trackTop + newTotal * p;
          if (Math.abs(window.scrollY - target) > 2) {
            window.scrollTo({ top: target, behavior: 'instant' });
          }
        }
        lastTotal = newTotal;
      }
      onScroll();
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('wheel', cancelSnap, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(snapTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('wheel', cancelSnap);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [reducedMotion]);

  const scrollToExpertiseCategory = (index: number) => {
    const track = trackRef.current;
    if (!track) return;

    const rect = track.getBoundingClientRect();
    const trackTop = window.scrollY + rect.top;
    const stageH = stageRef.current?.clientHeight || window.innerHeight;
    const total = rect.height - stageH;
    const targetProgress =
      EXPERTISE_CAT_START + ((index + 0.5) / EXPERTISE_CAT_STEPS) * EXPERTISE_CAT_SPAN;

    window.scrollTo({
      top: trackTop + total * targetProgress,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  /* --- drag / throw scrubbing ------------------------------------- */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const drag = {
      pending: false,
      active: false,
      pointerId: -1,
      startX: 0,
      startY: 0,
      startScroll: 0,
      lastX: 0,
      lastT: 0,
      velocity: 0,
      factor: 1,
      raf: 0,
    };

    const stopMomentum = () => {
      if (drag.raf) cancelAnimationFrame(drag.raf);
      drag.raf = 0;
      drag.velocity = 0;
    };

    const onDown = (e: PointerEvent) => {
      // Interactive overlays (wheel segments, TechText glyphs) handle their own
      // pointer input; capturing here would swallow their clicks.
      if ((e.target as HTMLElement | null)?.closest('a,button,#expertise-stage')) return;
      stopMomentum();
      const track = trackRef.current;
      const total = track ? track.getBoundingClientRect().height - window.innerHeight : 0;
      drag.pending = true;
      drag.active = false;
      drag.pointerId = e.pointerId;
      drag.startX = e.clientX;
      drag.startY = e.clientY;
      drag.startScroll = window.scrollY;
      drag.lastX = e.clientX;
      drag.lastT = performance.now();
      drag.velocity = 0;
      drag.factor = total / Math.max(1, window.innerWidth * 0.6);
      stage.setPointerCapture?.(e.pointerId);
    };

    const onMove = (e: PointerEvent) => {
      if (!drag.pending || e.pointerId !== drag.pointerId) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;

      if (!drag.active) {
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.15) {
          drag.active = true;
        } else if (Math.abs(dy) > 8) {
          drag.pending = false;
          return;
        } else {
          return;
        }
      }

      const now = performance.now();
      const dt = now - drag.lastT;
      if (dt > 0) {
        drag.velocity = (e.clientX - drag.lastX) / dt;
        drag.lastX = e.clientX;
        drag.lastT = now;
      }

      window.scrollTo({ top: drag.startScroll - dx * drag.factor, behavior: 'instant' });
    };

    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== drag.pointerId) return;
      const wasActive = drag.active;
      drag.pending = false;
      drag.active = false;
      stage.releasePointerCapture?.(e.pointerId);

      if (!wasActive) return;

      const step = () => {
        const delta = -drag.velocity * drag.factor * 16;
        window.scrollBy({ top: delta, behavior: 'instant' });
        drag.velocity *= 0.93;
        if (Math.abs(drag.velocity) > 0.02) {
          drag.raf = requestAnimationFrame(step);
        } else {
          drag.raf = 0;
        }
      };
      drag.raf = requestAnimationFrame(step);
    };

    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerup', onUp);
    stage.addEventListener('pointercancel', onUp);
    stage.addEventListener('lostpointercapture', onUp);

    return () => {
      stopMomentum();
      stage.removeEventListener('pointerdown', onDown);
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerup', onUp);
      stage.removeEventListener('pointercancel', onUp);
      stage.removeEventListener('lostpointercapture', onUp);
    };
  }, []);

  return (
    <section
      id="journey"
      aria-label="The Journey — 2023 to present"
      className="relative w-full overflow-clip bg-white text-[#3f3f46] transition-colors duration-300 dark:bg-[#09090b] dark:text-zinc-100"
    >
      {/* ---------- Heading ---------- */}
      <div className="mx-auto w-full px-5 pt-20 pb-12 sm:px-8 md:px-10 lg:px-12 lg:pt-24 lg:pb-16 xl:px-16 2xl:px-24">
        <div className="flex flex-col items-center gap-10 text-center lg:flex-row lg:items-center lg:justify-between lg:gap-12 lg:text-left">
          <div ref={headingRef} className="h-[96px] w-full min-w-0 sm:h-[116px] lg:h-[140px] lg:w-[580px]">
            {headingInView && (
            <TechText
              text="The Journey"
              fontFamily="Space Grotesk, Inter, system-ui, sans-serif"
              fontWeight={700}
              fontSize={isDesktop ? 84 : 52}
              letterSpacing={-0.04}
              align={isDesktop ? 'left' : 'center'}
              color={isDark ? '#f4f4f5' : GRAPHITE_COLORS.primary}
              accentColor={GRAPHITE_COLORS.secondary}
              reveal="letter"
              reach={160}
              softness={0.7}
              lineStyle="dashed"
              dashLength={4}
              dashGap={2}
              strokeWidth={1.5}
              specks={12}
              selection
              draggable
              bounce={0.4}
              clickKick
              sweep
              speed={0.95}
              intro="metrics"
              introDuration={1.6}
              inset={2}
              className="h-[96px] sm:h-[116px] lg:h-[140px]"
            />
            )}
          </div>

          <div className="shrink-0">
            <CircularText
              text="SCROLL TO TRAVEL  •  2023 TO PRESENT  •  "
              size={132}
              fontSize={12.5}
              duration={26}
              color={isDark ? '#a1a1aa' : GRAPHITE_COLORS.secondary}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#71717a]/35 text-[#3f3f46] dark:border-[#71717a]/40 dark:text-zinc-300">
                <ArrowDown className="h-4 w-4" />
              </span>
            </CircularText>
          </div>
        </div>
      </div>

      {/* ---------- Scroll track ---------- */}
      <div ref={trackRef} className="relative h-[1500vh]">
        <div
          ref={stageRef}
          // No clipping, on purpose. Chrome on Android brings its bars back on
          // any scroll towards the top, and they then cover the top of the
          // screen — and with it this dial. Letting the wheel paint past the
          // stage's box keeps it visible in the strip that is left.
          className="sticky top-0 h-[var(--stage-h)]"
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
                count={520}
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

          {/* 3D ribbon */}
          <JourneyScene
            progress={progressRef}
            isDark={isDark}
            reducedMotion={reducedMotion}
            onActiveChange={setActiveIndex}
            fadeRef={fadeRef}
            className="absolute inset-0 z-[2]"
          />

          {/* buffer-stop wash — driven by the scene each frame */}
          <div
            ref={fadeRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[6] opacity-0"
            style={{ backgroundColor: isDark ? '#09090b' : '#ffffff' }}
          />

          {/* Expertise assembles in place once the wash covers the frame */}
          <ExpertiseStage
            visible={expertise.on}
            entrance={expertise.entrance}
            content={expertise.content}
            active={expertise.cat}
            isDark={isDark}
            reducedMotion={reducedMotion}
            onSelect={scrollToExpertiseCategory}
          />

          {/* chapter cards */}
          {JOURNEY.map((entry, i) => {
            const active = i === activeIndex;
            const sideClasses =
              entry.side === 'left'
                ? 'md:left-0 md:right-auto md:justify-start md:pl-10 lg:pl-16'
                : 'md:right-0 md:left-auto md:justify-end md:pr-10 lg:pr-16';

            return (
              <div
                key={entry.year}
                aria-hidden={!active}
                className={`pointer-events-none absolute inset-x-0 bottom-16 left-0 right-0 z-[4] flex items-center justify-center px-5 transition-all duration-500 ease-out md:inset-y-0 md:bottom-auto md:h-full md:w-[46%] md:px-0 ${sideClasses} ${
                  active && !expertise.on
                    ? 'translate-x-0 opacity-100'
                   : entry.side === 'left'
                      ? '-translate-x-10 opacity-0'
                      : 'translate-x-10 opacity-0'
                }`}
              >
                <div
                  className={`pointer-events-auto w-full max-w-md p-4 transition-transform duration-500 ease-out sm:p-6 md:p-7 ${
                    active ? 'translate-y-0' : 'translate-y-3'
                  }`}
                >
                  <div className="flex items-center gap-3 font-[var(--font-mono)] text-[11px] font-medium tracking-[0.18em] uppercase text-[#71717a] dark:text-zinc-400">
                    <span>{entry.year}</span>
                    <span aria-hidden="true" className="h-px w-6 bg-[#71717a]/40" />
                    <span>{entry.title}</span>
                  </div>

                  <p className="mt-3 font-[var(--font-display)] text-lg font-bold tracking-tight text-[#3f3f46] sm:mt-4 sm:text-2xl dark:text-zinc-100">
                    {entry.lead}
                  </p>

                  <div className="mt-2.5 space-y-2.5 text-[13px] leading-relaxed text-[#71717a] sm:mt-3 sm:space-y-3 sm:text-sm dark:text-zinc-400">
                    {entry.body.map((paragraph) => (
                      <p key={paragraph.slice(0, 32)}>{paragraph}</p>
                    ))}
                  </div>

                  <p className="mt-3 border-t border-[#71717a]/20 pt-3 font-[var(--font-display)] text-sm font-semibold tracking-tight text-[#3f3f46] sm:mt-4 sm:pt-4 sm:text-base dark:border-[#71717a]/20 dark:text-zinc-200">
                    {entry.closing}
                  </p>
                </div>
              </div>
            );
          })}

          {/* scroll hint */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-6 left-1/2 z-[5] flex -translate-x-1/2 items-center gap-2 whitespace-nowrap font-[var(--font-mono)] text-[11px] tracking-[0.16em] uppercase text-[#71717a] transition-opacity duration-500 dark:text-zinc-500 ${
              started || expertise.on ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <ChevronDown className="h-3.5 w-3.5 animate-bounce" />
            <span>Scroll to travel</span>
          </div>
        </div>
      </div>
    </section>
  );
}

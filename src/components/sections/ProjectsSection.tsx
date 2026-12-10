import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Landmark, MessagesSquare, ShieldCheck, Activity } from 'lucide-react';
import TechText from '../reactbits/TechText';
import useIsDesktop from '../../hooks/useIsDesktop';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';
import { useTheme } from '../../context/ThemeContext';
import { GRAPHITE_COLORS } from '../../data/profile';
import { PROJECTS, type Project } from '../../data/projects';

const STEPS = PROJECTS.length;

/* Scroll choreography — all values are progress through the track. */
const TITLE_OUT_START = 0.1;
const TITLE_OUT_SPAN = 0.08;
const REVEAL_START = 0.115;
const REVEAL_SPAN = 0.065;
const STOP_START = 0.15;
const STOP_SPAN = 0.72;

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const smoothstep = (value: number) => value * value * (3 - 2 * value);
const pad = (value: number) => String(value).padStart(2, '0');

const GLYPHS = [ShieldCheck, MessagesSquare, Landmark, Activity] as const;

function GithubMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
      <path d="M12 1.27a11 11 0 0 0-3.48 21.46c.55.09.73-.24.73-.53v-1.85c-3.03.66-3.67-1.45-3.67-1.45-.5-1.29-1.21-1.63-1.21-1.63-.99-.68.07-.67.07-.67 1.09.08 1.67 1.12 1.67 1.12.97 1.66 2.54 1.18 3.16.9.1-.7.38-1.18.69-1.45-2.42-.27-4.96-1.21-4.96-5.38 0-1.19.42-2.16 1.12-2.92-.11-.28-.49-1.39.11-2.89 0 0 .92-.29 3 1.12a10.4 10.4 0 0 1 5.46 0c2.08-1.41 3-1.12 3-1.12.6 1.5.22 2.61.11 2.89.7.76 1.12 1.73 1.12 2.92 0 4.18-2.55 5.1-4.98 5.37.39.34.74 1.01.74 2.04v3.02c0 .29.19.63.74.53A11 11 0 0 0 12 1.27Z" />
    </svg>
  );
}

interface ProjectCardProps {
  project: Project;
  index: number;
  active: boolean;
  position: number;
  reducedMotion: boolean;
}

function ProjectCard({ project, index, active, position, reducedMotion }: ProjectCardProps) {
  const Icon = GLYPHS[index % GLYPHS.length];

  return (
    <article
      aria-hidden={!active}
      aria-label={`${project.index} — ${project.name}`}
      className="absolute inset-0 overflow-hidden rounded-2xl border border-[#71717a]/25 bg-white shadow-[0_36px_80px_-48px_rgba(24,24,27,0.5),0_12px_28px_-18px_rgba(24,24,27,0.18)] will-change-transform dark:border-[#71717a]/30 dark:bg-[#0c0c0f] dark:shadow-[0_36px_90px_-40px_rgba(0,0,0,0.95),0_12px_30px_-18px_rgba(0,0,0,0.7)]"
      style={{
        zIndex: 40 - Math.abs(position),
        opacity: position === 0 ? 1 : position < 0 ? 0.96 : 0,
        transform: `translateY(${position < 0 ? position * 16 : position * 46}px) scale(${
          position < 0 ? 1 + position * 0.026 : 1
        })`,
        transformOrigin: '50% 12%',
        pointerEvents: position === 0 ? 'auto' : 'none',
        transition: reducedMotion
          ? 'none'
          : 'transform 640ms cubic-bezier(0.16, 1, 0.3, 1), opacity 420ms ease',
      }}
    >
      {/* faint technical grid inside the card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.55] [background-image:linear-gradient(to_right,rgba(113,113,122,0.12)_1px,transparent_1px),linear-gradient(to_bottom,rgba(113,113,122,0.12)_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_78%)] dark:opacity-[0.35]"
      />

      <div className="relative flex h-full flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-[#71717a]/15 px-5 py-3.5 sm:px-7 sm:py-4 lg:px-9 dark:border-[#71717a]/20">
          <span className="flex items-center gap-3 font-[var(--font-mono)] text-[10.5px] font-medium tracking-[0.2em] text-[#71717a] uppercase dark:text-zinc-400">
            <span>{project.index}</span>
            <span aria-hidden="true" className="h-px w-6 bg-[#71717a]/40 dark:bg-[#71717a]/45" />
            <span>{pad(STEPS)}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#71717a]/25 px-2.5 py-1 font-[var(--font-mono)] text-[9px] tracking-[0.18em] text-[#71717a] uppercase dark:border-[#71717a]/30 dark:text-zinc-400">
            <span className="h-1 w-1 rounded-full bg-[#3f3f46] dark:bg-zinc-300" />
            Selected work
          </span>
        </div>

        <div className="grid min-h-0 flex-1 gap-5 px-5 py-4 sm:px-7 sm:py-5 lg:grid-cols-[minmax(0,1.32fr)_minmax(0,0.68fr)] lg:gap-8 lg:px-9 lg:py-6">
          <div
            className="project-scroll flex min-h-0 min-w-0 flex-col overflow-y-auto [scrollbar-width:thin] [scrollbar-color:rgba(113,113,122,0.35)_transparent]"
            tabIndex={active ? 0 : -1}
            aria-label={`${project.name} details`}
          >
            <h3 className="project-name font-[var(--font-display)] text-[26px] leading-[1.02] font-bold tracking-[-0.04em] text-[#3f3f46] sm:text-[32px] lg:text-[38px] dark:text-zinc-100">
              {project.name}
            </h3>
            <p className="project-tagline mt-2 font-[var(--font-mono)] text-[9.5px] leading-relaxed font-medium tracking-[0.2em] text-[#71717a] uppercase sm:text-[10.5px] dark:text-zinc-500">
              {project.tagline}
            </p>
            <p className="project-body mt-3 text-[12.5px] leading-relaxed text-[#71717a] sm:mt-4 sm:text-[13.5px] lg:text-sm dark:text-zinc-400">
              {project.body}
            </p>

            <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-4 sm:pt-5">
              <div className="project-stack flex max-w-full flex-wrap gap-1.5">
                {project.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-full border border-[#71717a]/22 px-2.5 py-1 font-[var(--font-mono)] text-[10px] tracking-[0.02em] text-[#71717a] dark:border-[#71717a]/28 dark:text-zinc-400"
                  >
                    {tech}
                  </span>
                ))}
              </div>
              <a
                href={project.github}
                target="_blank"
                rel="noopener noreferrer"
                tabIndex={active ? 0 : -1}
                aria-label={`Open ${project.name} on GitHub`}
                className="group/link inline-flex flex-none items-center gap-2 rounded-full border border-[#3f3f46]/20 bg-[#3f3f46] px-3.5 py-2 font-[var(--font-mono)] text-[10px] font-medium tracking-[0.08em] text-white transition-colors duration-200 hover:bg-black focus:outline-none focus-visible:ring-2 focus-visible:ring-[#71717a] dark:border-white/10 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
              >
                <GithubMark />
                <span>GitHub</span>
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* blueprint plate — desktop only, keeps the mobile card content-first */}
          <div className="relative hidden overflow-hidden rounded-xl border border-dashed border-[#71717a]/30 bg-[#fafafa]/70 p-4 lg:flex lg:flex-col dark:border-[#71717a]/30 dark:bg-white/[0.025]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-70 [background-image:linear-gradient(to_right,rgba(113,113,122,0.14)_1px,transparent_1px),linear-gradient(to_bottom,rgba(113,113,122,0.14)_1px,transparent_1px)] [background-size:26px_26px] [mask-image:radial-gradient(circle_at_50%_45%,black,transparent_75%)] dark:opacity-45"
            />
            <div className="relative flex items-center justify-between">
              <span className="font-[var(--font-mono)] text-[9px] tracking-[0.22em] text-[#71717a] uppercase dark:text-zinc-500">
                Module
              </span>
              <span className="font-[var(--font-mono)] text-[9px] tracking-[0.18em] text-[#71717a]/70 uppercase dark:text-zinc-600">
                {project.index} / {pad(STEPS)}
              </span>
            </div>

            <div className="relative flex flex-1 items-center justify-center">
              <span
                aria-hidden="true"
                className="absolute h-[104px] w-[104px] rotate-45 rounded-[14px] border border-[#71717a]/25"
              />
              <span
                aria-hidden="true"
                className="absolute h-[78px] w-[78px] rotate-45 rounded-[10px] border border-dashed border-[#71717a]/40 dark:border-[#71717a]/45"
              />
              <Icon
                className="relative h-12 w-12 text-[#3f3f46] dark:text-zinc-200"
                strokeWidth={1.15}
                aria-hidden="true"
              />
            </div>

            <div className="relative flex items-center justify-between gap-2">
              <span className="font-[var(--font-mono)] text-[9px] tracking-[0.18em] text-[#71717a] uppercase dark:text-zinc-500">
                {project.id}
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-[#3f3f46]/70 dark:bg-zinc-300/80" aria-hidden="true" />
            </div>

            <span
              aria-hidden="true"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 font-[var(--font-display)] text-[92px] leading-none font-bold tracking-tighter text-transparent [-webkit-text-stroke:1px_rgba(113,113,122,0.3)] dark:[-webkit-text-stroke:1px_rgba(161,161,170,0.28)]"
              style={{ writingMode: 'vertical-rl' }}
            >
              {project.index}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function ProjectsSection() {
  const { isDark } = useTheme();
  const wide = useIsDesktop(1024);
  const reducedMotion = usePrefersReducedMotion();

  const trackRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState({ enter: 0, exit: 0, reveal: 0, active: -1 });

  useEffect(() => {
    let raf = 0;

    const update = () => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = rect.height - vh;
      const p = total > 0 ? clamp01(-rect.top / total) : 0;

      const enter = clamp01((vh - rect.top) / (vh * 0.75));
      const exit = smoothstep(clamp01((p - TITLE_OUT_START) / TITLE_OUT_SPAN));
      const reveal = smoothstep(clamp01((p - REVEAL_START) / REVEAL_SPAN));
      const active =
        p >= STOP_START
          ? Math.min(STEPS - 1, Math.floor(((p - STOP_START) / STOP_SPAN) * STEPS))
          : -1;

      setPhase((prev) =>
        Math.abs(prev.enter - enter) < 0.012 &&
        Math.abs(prev.exit - exit) < 0.012 &&
        Math.abs(prev.reveal - reveal) < 0.012 &&
        prev.active === active
          ? prev
          : { enter, exit, reveal, active },
      );
    };

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const goTo = (index: number) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const trackTop = window.scrollY + rect.top;
    const total = rect.height - window.innerHeight;
    const target = Math.min(STEPS - 1, Math.max(0, index));
    const progress = STOP_START + ((target + 0.5) / STEPS) * STOP_SPAN;
    window.scrollTo({
      top: trackTop + total * progress,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        if (phase.active < STEPS - 1) {
          event.preventDefault();
          goTo(phase.active + 1);
        }
        break;
      case 'ArrowUp':
      case 'ArrowLeft':
        if (phase.active > 0) {
          event.preventDefault();
          goTo(phase.active - 1);
        }
        break;
      case 'Home':
        event.preventDefault();
        goTo(0);
        break;
      case 'End':
        event.preventDefault();
        goTo(STEPS - 1);
        break;
      default:
        break;
    }
  };

  const titleOpacity = clamp01(phase.enter) * (1 - phase.exit);
  const titleOffset = (1 - clamp01(phase.enter)) * 5 - phase.exit * 48;
  const activeLabel = phase.active < 0 ? '—' : pad(phase.active + 1);

  return (
    <section
      id="projects"
      aria-label="Projects — selected work"
      className="relative w-full overflow-clip bg-white text-[#3f3f46] transition-colors duration-300 dark:bg-[#09090b] dark:text-zinc-100"
    >
      <div ref={trackRef} className="relative h-[440vh]">
        <div
          className="sticky top-0 h-[100svh] overflow-hidden supports-[height:100lvh]:h-[100lvh]"
          tabIndex={0}
          onKeyDown={onKeyDown}
          role="region"
          aria-roledescription="carousel"
          aria-label="Projects stack — use scroll or arrow keys"
        >
          {/* blueprint backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 opacity-80 dark:opacity-100"
          >
            <div className="absolute inset-0 [background-image:linear-gradient(to_right,rgba(113,113,122,0.10)_1px,transparent_1px),linear-gradient(to_bottom,rgba(113,113,122,0.10)_1px,transparent_1px)] [background-size:72px_72px] [mask-image:radial-gradient(ellipse_at_center,black_10%,transparent_78%)] dark:opacity-50" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_52%,rgba(63,63,70,0.055),transparent_62%)] dark:bg-[radial-gradient(ellipse_at_50%_52%,rgba(244,244,245,0.05),transparent_62%)]" />
          </div>

          {/* Title — enters, then scrolls away for good. */}
          <div
            className="absolute left-1/2 top-[43%] z-20 w-[min(92vw,980px)] text-center"
            style={{
              opacity: titleOpacity,
              transform: `translate(-50%, -50%) translateY(${titleOffset}vh)`,
              transition: reducedMotion ? 'none' : 'transform 120ms linear, opacity 160ms linear',
              pointerEvents: 'none',
            }}
          >
            <h2 className="sr-only">Projects</h2>
            <TechText
              text="Projects"
              fontFamily="Space Grotesk, Inter, system-ui, sans-serif"
              fontWeight={700}
              fontSize={wide ? 112 : 62}
              letterSpacing={-0.04}
              align="center"
              color={isDark ? '#f4f4f5' : GRAPHITE_COLORS.primary}
              accentColor={GRAPHITE_COLORS.secondary}
              reveal="letter"
              reach={180}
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
              introDuration={1.5}
              inset={2}
              className="h-[120px] sm:h-[150px] lg:h-[176px]"
            />
          </div>

          {/* Stack */}
          <div
            className="absolute inset-0 z-10 flex items-center justify-center px-4 sm:px-6 lg:px-10"
            style={{
              opacity: phase.reveal,
              transform: `translateY(${(1 - phase.reveal) * 28}px)`,
              transition: reducedMotion ? 'none' : 'opacity 320ms linear, transform 480ms cubic-bezier(0.16, 1, 0.3, 1)',
              pointerEvents: phase.reveal > 0.75 && phase.active >= 0 ? 'auto' : 'none',
            }}
          >
            <div className="relative h-[min(72svh,560px)] w-[min(94vw,1080px)] sm:h-[min(70svh,600px)] lg:h-[min(70vh,560px)]">
              {PROJECTS.map((project, index) => {
                const position = phase.active < 0 ? 2 + index : index - phase.active;
                return (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    index={index}
                    active={position === 0}
                    position={position}
                    reducedMotion={reducedMotion}
                  />
                );
              })}
            </div>
          </div>

          {/* Step controls */}
          <div
            className="absolute inset-x-0 bottom-4 z-20 flex justify-center px-4 sm:bottom-6"
            style={{
              opacity: phase.reveal,
              transform: `translateY(${(1 - phase.reveal) * 12}px)`,
              transition: reducedMotion ? 'none' : 'opacity 280ms linear, transform 360ms ease-out',
              pointerEvents: phase.reveal > 0.75 ? 'auto' : 'none',
            }}
          >
            <div className="inline-flex items-center gap-1 rounded-full border border-[#71717a]/25 bg-white/85 px-1.5 py-1.5 shadow-[0_10px_30px_-18px_rgba(24,24,27,0.45)] backdrop-blur-md dark:border-[#71717a]/30 dark:bg-[#0c0c0f]/85 dark:shadow-[0_10px_30px_-14px_rgba(0,0,0,0.8)]">
              <button
                type="button"
                onClick={() => goTo(phase.active - 1)}
                disabled={phase.active <= 0}
                aria-label="Previous project"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#3f3f46] transition-colors duration-200 hover:bg-[#3f3f46]/10 disabled:cursor-default disabled:opacity-30 dark:text-zinc-300 dark:hover:bg-[#71717a]/25"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="min-w-[64px] text-center font-[var(--font-mono)] text-[10px] font-medium tracking-[0.18em] text-[#3f3f46] dark:text-zinc-200">
                {activeLabel}
                <span className="text-[#71717a]/70 dark:text-zinc-500"> / {pad(STEPS)}</span>
              </span>
              <button
                type="button"
                onClick={() => goTo(phase.active + 1)}
                disabled={phase.active >= STEPS - 1}
                aria-label="Next project"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#3f3f46] transition-colors duration-200 hover:bg-[#3f3f46]/10 disabled:cursor-default disabled:opacity-30 dark:text-zinc-300 dark:hover:bg-[#71717a]/25"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Scroll hint */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-7 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap font-[var(--font-mono)] text-[10.5px] tracking-[0.18em] text-[#71717a] uppercase transition-opacity duration-500 dark:text-zinc-500"
            style={{ opacity: clamp01(phase.enter) * (1 - phase.reveal) }}
          >
            <ChevronDown className="h-3.5 w-3.5 animate-bounce" aria-hidden="true" />
            <span>Scroll to stack</span>
          </div>
        </div>
      </div>
    </section>
  );
}

import { useRef } from 'react';
import useIsDesktop from '../../hooks/useIsDesktop';
import { EXPERTISE } from '../../data/expertise';
import SectionHeading from './SectionHeading';
import CardSwap, { Card, type CardSwapHandle } from '../expertise/CardSwap';
import Shelf from '../expertise/Shelf';

/**
 * Expertise overlay (round 3): assembled IN-PLACE inside the journey stage
 * as the camera passes through the Buffer Stop. The heading rises from the
 * middle, lands, then scrolls up and out of the way while the wide card deck
 * and shelf take over and step through categories in discrete stops.
 */
interface ExpertiseStageProps {
  visible: boolean;
  /** -1 until the category sequence begins; then 0..5 */
  active: number;
  isDark: boolean;
  reducedMotion: boolean;
  /** 0..1 — the title rising and settling into its final slot. */
  entrance: number;
  /** 0..1 — the deck/shelf assembling only after the title has landed. */
  content: number;
  /** 0..1 — the title scrolling up and out once the deck has settled. */
  exit: number;
}

export default function ExpertiseStage({
  visible,
  active,
  isDark,
  reducedMotion,
  entrance,
  content,
  exit,
}: ExpertiseStageProps) {
  const wide = useIsDesktop(1024);
  const swapRef = useRef<CardSwapHandle | null>(null);

  const catIndex = Math.max(0, active);
  const category = EXPERTISE[catIndex];

  const titleShift = (1 - entrance) * 32 - exit * 58;
  const titleOpacity = Math.max(0, entrance * (1 - Math.min(1, exit * 1.4)));

  return (
    <div
      id="expertise-stage"
      aria-hidden={!visible}
      className={`absolute inset-0 z-[7] overflow-hidden transition-opacity duration-500 ${
        visible ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      {/* Title — independently positioned, then scrolled up and away. */}
      <div
        className="absolute inset-x-0 z-10 px-5 sm:px-8 md:px-10 lg:px-12 xl:px-16 2xl:px-24"
        style={{
          top: wide ? 96 : 80,
          opacity: titleOpacity,
          transform: `translateY(${titleShift}vh)`,
          transition: 'transform 90ms linear, opacity 150ms linear',
        }}
      >
        <SectionHeading title="Expertise" />
      </div>

      {/* Deck + shelf are placed independently, so the heading never shifts them. */}
      <div
        className="absolute inset-x-0 bottom-0 px-5 sm:px-8 md:px-10 lg:px-12 xl:px-16 2xl:px-24"
        style={{
          top: wide ? '17%' : '15%',
          opacity: content,
          transform: `translateY(${(1 - content) * 16 - exit * (wide ? 110 : 24)}px)`,
          transition: 'opacity 260ms linear, transform 320ms ease-out',
          pointerEvents: content > 0.8 ? 'auto' : 'none',
        }}
      >
        <div className="grid h-full min-h-0 grid-rows-[minmax(0,1fr)_minmax(0,0.7fr)] gap-4 sm:gap-6 lg:grid-rows-none lg:grid-cols-[minmax(0,1.18fr)_minmax(0,0.82fr)] lg:items-center lg:gap-12 xl:gap-16">
          <div className="flex h-full min-h-0 flex-col justify-center">
            <div className="flex min-h-0 flex-1 items-center justify-center">
              {visible && (
                <CardSwap
                  ref={swapRef}
                  width={wide ? 600 : 344}
                  height={wide ? 372 : 440}
                  cardDistance={0}
                  verticalDistance={wide ? 42 : 34}
                  depth={100}
                  skewAmount={0}
                  visibleCards={3}
                  autoplay={false}
                  draggable={false}
                  pauseOnHover={false}
                  speed={0.9}
                  bounce={0}
                  activeIndex={catIndex}
                  theme={isDark ? 'dark' : 'light'}
                  className="h-full w-full"
                >
                  {EXPERTISE.map((cat) => (
                    <Card key={cat.id}>
                      <div className="flex h-full flex-col p-4 sm:p-5 lg:p-6 xl:p-7">
                        <div className="flex items-center justify-between gap-3 font-[var(--font-mono)] text-[10.5px] font-medium tracking-[0.18em] text-[#71717a] uppercase dark:text-zinc-400">
                          <span className="flex items-center gap-3">
                            <span>{cat.index}</span>
                            <span aria-hidden="true" className="h-px w-6 bg-[#71717a]/40" />
                            <span>{String(EXPERTISE.length).padStart(2, '0')}</span>
                          </span>
                          <span className="hidden items-center gap-1.5 rounded-full border border-[#71717a]/25 px-2.5 py-1 text-[9.5px] tracking-[0.16em] sm:inline-flex dark:border-[#71717a]/30">
                            <span className="h-1 w-1 rounded-full bg-[#3f3f46] dark:bg-zinc-300" />
                            Expertise
                          </span>
                        </div>

                        <div className="mt-3 grid min-h-0 flex-1 gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)]">
                          {/* left: title + narrative */}
                          <div className="min-w-0">
                            <h3 className="font-[var(--font-display)] text-[22px] leading-[1.1] font-bold tracking-tight text-[#3f3f46] sm:text-2xl lg:text-[27px] dark:text-zinc-100">
                              {cat.title}
                            </h3>
                            <p className="mt-2.5 line-clamp-5 text-[14px] leading-snug text-[#71717a] sm:text-sm lg:mt-3 lg:line-clamp-none dark:text-zinc-400">
                              {cat.body}
                            </p>
                          </div>

                          {/* right: what that looks like in practice + tools */}
                          <div className="flex min-w-0 flex-col lg:border-l lg:border-[#71717a]/15 lg:pl-5 xl:pl-6">
                            <p className="font-[var(--font-mono)] text-[9.5px] font-medium tracking-[0.22em] text-[#71717a] uppercase dark:text-zinc-500">
                              In practice
                            </p>
                            <ul className="mt-2 space-y-1.5">
                              {cat.highlights.map((item) => (
                                <li
                                  key={item}
                                  className="flex items-start gap-2 text-[13px] leading-snug text-[#3f3f46] dark:text-zinc-300"
                                >
                                  <span
                                    aria-hidden="true"
                                    className="mt-[7px] h-[5px] w-[5px] flex-none rotate-45 bg-[#71717a] dark:bg-zinc-500"
                                  />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                            <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
                              {cat.icons.map((icon) => (
                                <span
                                  key={icon.id}
                                  className="cursor-default rounded-full border border-[#71717a]/25 px-2.5 py-1 font-[var(--font-mono)] text-[11px] tracking-[0.03em] text-[#71717a] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#71717a]/45 hover:bg-[#3f3f46]/8 hover:text-[#3f3f46] dark:border-[#71717a]/30 dark:text-zinc-400 dark:hover:border-[#71717a]/50 dark:hover:bg-[#71717a]/15 dark:hover:text-zinc-100"
                                >
                                  {icon.label}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </CardSwap>
              )}
            </div>
          </div>

          <div className="flex min-h-0 items-center justify-center lg:translate-y-10">
            <Shelf category={category} assembled={visible} isDark={isDark} reducedMotion={reducedMotion} />
          </div>
        </div>
      </div>

      {/* scoped styles: icon grey/hover rule, assemble pop, orbit accent */}
      <style>{`
        @keyframes icon-pop {
          from { opacity: 0; transform: scale(0.4) translateY(8px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .shelf-icon {
          cursor: pointer;
          transition: transform 200ms ease, filter 200ms ease;
          filter: drop-shadow(0 3px 3px rgba(63, 63, 70, 0.22));
        }
        /* Near-black brand marks become light silhouettes in dark mode so
           they stay legible without a badge behind every icon. */
        .shelf-icon--light {
          filter: brightness(0) invert(1) brightness(0.95) drop-shadow(0 3px 4px rgba(0, 0, 0, 0.55));
        }
        .shelf-plinth {
          background: linear-gradient(180deg, #ffffff 0%, #d4d4d8 38%, #8f8f98 100%);
          border: 1px solid rgba(63, 63, 70, 0.32);
          box-shadow: 0 2px 3px rgba(63, 63, 70, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.95);
          transition: transform 200ms ease;
        }
        .dark .shelf-plinth {
          background: linear-gradient(180deg, #a1a1aa 0%, #52525b 42%, #1f1f23 100%);
          border-color: rgba(255, 255, 255, 0.14);
          box-shadow: 0 2px 3px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.22);
        }
        .shelf-item:hover .shelf-icon {
          transform: translateY(-4px) scale(1.14);
          filter: drop-shadow(0 6px 7px rgba(63, 63, 70, 0.3));
        }
        .shelf-item:hover .shelf-icon--light {
          filter: brightness(0) invert(1) brightness(1.06) drop-shadow(0 6px 8px rgba(0, 0, 0, 0.7));
        }
        .shelf-item:hover .shelf-plinth {
          transform: translateX(-50%) translateY(calc(38% + 1px)) scaleX(1.04);
        }
      `}</style>
    </div>
  );
}

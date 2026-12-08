import { useEffect, useRef } from 'react';
import useIsDesktop from '../../hooks/useIsDesktop';
import { EXPERTISE } from '../../data/expertise';
import SectionHeading from './SectionHeading';
import CardSwap, { Card, type CardSwapHandle } from '../expertise/CardSwap';
import Shelf from '../expertise/Shelf';

/**
 * Expertise overlay (round 2): assembled IN-PLACE inside the journey stage
 * as the camera passes through the Buffer Stop. The heading starts centered,
 * rises into its final position, then the card and shelf resolve into place.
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
}

export default function ExpertiseStage({ visible, active, isDark, reducedMotion, entrance, content }: ExpertiseStageProps) {
  const wide = useIsDesktop(1024);
  const swapRef = useRef<CardSwapHandle | null>(null);
  const frontRef = useRef(0);
  const swapTimerRef = useRef<number | undefined>(undefined);

  const catIndex = Math.max(0, active);
  const category = EXPERTISE[catIndex];


  /* scroll → CardSwap: one step per category change (same reconcile as
     the standalone section had — min-modular next/prev) */
  useEffect(() => {
    const desired = catIndex;
    let guard = 0;
    const step = () => {
      if (frontRef.current === desired || guard >= EXPERTISE.length) return;
      guard += 1;
      const len = EXPERTISE.length;
      const fwd = (desired - frontRef.current + len) % len;
      const back = (frontRef.current - desired + len) % len;
      if (fwd <= back) swapRef.current?.next();
      else swapRef.current?.prev();
      swapTimerRef.current = window.setTimeout(step, 280);
    };
    step();
    return () => {
      if (swapTimerRef.current) clearTimeout(swapTimerRef.current);
    };
  }, [catIndex]);

  return (
    <div
      id="expertise-stage"
      aria-hidden={!visible}
      className={`absolute inset-0 z-[7] overflow-hidden transition-opacity duration-500 ${
        visible ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      {/* Title — absolutely positioned so it never pushes the content down. */}
      <div
        className="absolute inset-x-0 z-10 px-5 sm:px-8 md:px-10 lg:px-12 xl:px-16 2xl:px-24"
        style={{
          top: wide ? 96 : 80,
          opacity: entrance,
          transform: `translateY(${(1 - entrance) * 32}vh)`,
          transition: 'transform 80ms linear, opacity 140ms linear',
        }}
      >
        <SectionHeading title="Expertise" />
      </div>

      {/* Deck + shelf are placed independently, so the heading never shifts them. */}
      <div
        className="absolute inset-x-0 bottom-0 px-5 sm:px-8 md:px-10 lg:px-12 xl:px-16 2xl:px-24"
        style={{
          top: wide ? '18%' : '16%',
          opacity: content,
          transform: `translateY(${(1 - content) * 16}px)`,
          transition: 'opacity 260ms linear, transform 260ms linear',
          pointerEvents: content > 0.8 ? 'auto' : 'none',
        }}
      >
        <div className="grid h-full min-h-0 grid-rows-[minmax(0,1fr)_minmax(0,0.78fr)] gap-4 sm:gap-6 lg:grid-rows-none lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center lg:gap-16 xl:gap-20">
            <div className="flex min-h-0 h-full flex-col justify-center">
              <div className="flex min-h-0 flex-1 items-center justify-center">
                {visible && (
                  <CardSwap
                    ref={swapRef}
                    width={wide ? 460 : 350}
                    height={wide ? 430 : 390}
                    cardDistance={0}
                    verticalDistance={wide ? 56 : 42}
                    depth={100}
                    skewAmount={0}
                    visibleCards={wide ? 4 : 3}
                    autoplay={false}
                    draggable={false}
                    pauseOnHover={false}
                    speed={0.6}
                    theme={isDark ? 'dark' : 'light'}
                    onChange={(index) => { frontRef.current = index; }}
                    className="h-full w-full"
                  >
                    {EXPERTISE.map((cat) => (
                      <Card key={cat.id}>
                        <div className="flex h-full flex-col p-4 sm:p-6">
                          <div className="flex items-center gap-3 font-[var(--font-mono)] text-[11px] font-medium tracking-[0.18em] text-[#71717a] uppercase dark:text-zinc-400">
                            <span>{cat.index}</span><span aria-hidden="true" className="h-px w-6 bg-[#71717a]/40" /><span>{String(EXPERTISE.length).padStart(2, '0')}</span>
                          </div>
                          <h3 className="mt-2.5 font-[var(--font-display)] text-2xl leading-tight font-bold tracking-tight text-[#3f3f46] sm:text-2xl lg:mt-3 lg:text-[28px] dark:text-zinc-100">{cat.title}</h3>
                          <p className="mt-2 text-[15px] leading-snug text-[#71717a] sm:text-sm lg:mt-3 dark:text-zinc-400">{cat.body}</p>
                          <div className="mt-auto flex flex-wrap gap-1.5 pt-4 sm:gap-2">
                            {cat.icons.map((icon) => <span key={icon.id} className="cursor-default rounded-full border border-[#71717a]/25 px-2.5 py-1 font-[var(--font-mono)] text-[11.5px] tracking-[0.03em] text-[#71717a] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#71717a]/45 hover:bg-[#3f3f46]/8 hover:text-[#3f3f46] sm:text-[11px] dark:border-[#71717a]/30 dark:text-zinc-400 dark:hover:border-[#71717a]/50 dark:hover:bg-[#71717a]/15 dark:hover:text-zinc-100">{icon.label}</span>)}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </CardSwap>
                )}
              </div>
            </div>
            <div className="flex min-h-0 items-center justify-center lg:translate-y-14">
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
          filter: grayscale(1) contrast(0.72) brightness(0.92);
          cursor: pointer;
          transition: filter 200ms ease, transform 200ms ease;
        }
        .shelf-icon:hover {
          filter: none;
          transform: translateY(-4px) scale(1.14);
        }
      `}</style>
    </div>
  );
}

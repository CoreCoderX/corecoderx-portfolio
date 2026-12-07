import { useState } from 'react';
import AeroShards from '../reactbits/AeroShards';
import SectionHeading from './SectionHeading';
import Reveal from './Reveal';
import ResumeFolder from '../about/ResumeFolder';
import { useTheme } from '../../context/ThemeContext';
import { GRAPHITE_COLORS } from '../../data/profile';
import { ABOUT_FACTS, ABOUT_PARAGRAPHS } from '../../data/about';

export default function AboutSection() {
  const { isDark } = useTheme();
  const [bgFailed, setBgFailed] = useState(false);

  return (
    <section
      id="about"
      aria-label="About me"
      className="relative w-full overflow-clip bg-white text-[#3f3f46] transition-colors duration-300 dark:bg-[#09090b] dark:text-zinc-100"
    >
      {!bgFailed && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-70 dark:opacity-90"
        >
          <AeroShards
            shardColor={GRAPHITE_COLORS.primary}
            accentColor={GRAPHITE_COLORS.secondary}
            backgroundColor="transparent"
            placement="right"
            lightMode={!isDark}
            material="glass"
            markers="plus"
            count={380}
            mouseInteraction
            pulseOnClick={false}
            holdToGather={false}
            intro
            onError={() => setBgFailed(true)}
          />
        </div>
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-l from-white/45 via-white/10 to-transparent dark:from-[#09090b]/45 dark:via-[#09090b]/10 dark:to-transparent"
      />

      <div className="relative z-10 mx-auto w-full px-5 py-20 sm:px-8 md:px-10 lg:px-12 lg:py-24 xl:px-16 2xl:px-24">
        <div className="grid gap-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center lg:gap-16 xl:gap-24">
          {/* copy */}
          <div>
            <SectionHeading title="About Me" />

            <Reveal>
              <div className="mt-6 max-w-xl space-y-4 text-left text-sm leading-relaxed text-[#71717a] hyphens-auto sm:text-base dark:text-zinc-400 max-sm:text-justify">
                {ABOUT_PARAGRAPHS.map((paragraph) => (
                  <p key={paragraph.slice(0, 24)}>{paragraph}</p>
                ))}
              </div>
            </Reveal>

            <Reveal delay={90}>
              <dl className="mt-9 grid max-w-xl grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-4">
                {ABOUT_FACTS.map((fact) => (
                  <div
                    key={fact.label}
                    className="border-t border-[#71717a]/20 pt-3 dark:border-[#71717a]/20"
                  >
                    <dt className="font-[var(--font-mono)] text-[10px] font-medium tracking-[0.2em] text-[#71717a] uppercase dark:text-zinc-500">
                      {fact.label}
                    </dt>
                    <dd className="mt-1.5 font-[var(--font-display)] text-sm font-semibold tracking-tight text-[#3f3f46] dark:text-zinc-200">
                      {fact.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>

          {/* document */}
          <div>
            <Reveal delay={120}>
              <ResumeFolder />
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

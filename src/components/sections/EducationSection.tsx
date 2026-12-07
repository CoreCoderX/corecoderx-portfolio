import { useState } from 'react';
import { MapPin } from 'lucide-react';
import AeroShards from '../reactbits/AeroShards';
import SectionHeading from './SectionHeading';
import Reveal from './Reveal';
import TearTicket from '../education/TearTicket';
import { useTheme } from '../../context/ThemeContext';
import { GRAPHITE_COLORS } from '../../data/profile';
import { EDUCATION } from '../../data/education';
import type { EducationEntry } from '../../data/education';

function TicketArtwork({ entry }: { entry: EducationEntry }) {
  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <p className="font-[var(--font-mono)] text-[11px] font-medium tracking-[0.2em] text-white/70">
          {entry.period}
        </p>
      </div>

      <div className="mt-6">
        <h3 className="font-[var(--font-display)] text-xl leading-tight font-bold tracking-tight text-white sm:text-2xl">
          {entry.institution}
        </h3>
        <p className="mt-2 text-sm text-white/80">{entry.qualification}</p>
      </div>

      <p className="mt-6 flex items-center gap-1.5 font-[var(--font-mono)] text-[11px] text-white/70">
        <MapPin className="h-3.5 w-3.5" />
        {entry.location}
      </p>

      <div className="mt-5 border-t border-white/15 pt-4">
        <p className="font-[var(--font-mono)] text-[10px] tracking-[0.22em] text-white/55 uppercase">
          Areas of Interest
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {entry.interests.map((interest) => (
            <span
              key={interest}
              className="rounded-full border border-white/20 px-2.5 py-1 font-[var(--font-mono)] text-[11px] tracking-[0.03em] text-white/85"
            >
              {interest}
            </span>
          ))}
        </div>
      </div>
    </>
  );
}

function TicketStub({ entry }: { entry: EducationEntry }) {
  return (
    <>
      <div className="flex items-end gap-4">
        <div>
          <p className="font-[var(--font-mono)] text-[10px] tracking-[0.2em] text-white/60 uppercase">
            {entry.scoreLabel}
          </p>
          <p className="mt-1 font-[var(--font-display)] text-5xl leading-none font-bold tracking-tight text-white sm:text-6xl">
            {entry.score}
          </p>
        </div>
      </div>
      <div className="text-right">
        <p className="font-[var(--font-mono)] text-[10px] tracking-[0.2em] text-white/60 uppercase">
          {entry.stubLabel}
        </p>
        <p className="mt-1 font-[var(--font-display)] text-lg leading-tight font-bold tracking-tight text-white sm:text-xl">
          {entry.stubValue}
        </p>
      </div>
    </>
  );
}

export default function EducationSection() {
  const { isDark } = useTheme();
  const [bgFailed, setBgFailed] = useState(false);

  return (
    <section
      id="education"
      aria-label="Education"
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
            placement="left"
            lightMode={!isDark}
            material="glass"
            markers="plus"
            count={340}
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
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-white/45 via-white/10 to-transparent dark:from-[#09090b]/45 dark:via-[#09090b]/10 dark:to-transparent"
      />

      <div className="relative z-10 mx-auto w-full px-5 py-20 sm:px-8 md:px-10 lg:px-12 lg:py-24 xl:px-16 2xl:px-24">
        <SectionHeading title="Education" />

        <div className="mt-12 grid gap-12 md:grid-cols-2 md:gap-12 xl:gap-20">
          {EDUCATION.map((entry, i) => (
            <Reveal key={entry.id} delay={i * 110} className="flex w-full justify-center">
              <TearTicket
                stubLabel={`Tear off the ${entry.scoreLabel} stub`}
                stub={<TicketStub entry={entry} />}
              >
                <TicketArtwork entry={entry} />
              </TearTicket>
            </Reveal>
          ))}
        </div>

        <Reveal delay={220}>
          <p className="mt-10 font-[var(--font-mono)] text-[11px] tracking-[0.12em] text-[#71717a] dark:text-zinc-500">
            Transcripts and mark sheets available on request.
          </p>
        </Reveal>
      </div>
    </section>
  );
}

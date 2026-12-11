import { useState } from 'react';
import AeroShards from '../reactbits/AeroShards';
import SectionHeading from './SectionHeading';
import Reveal from './Reveal';
import CobaltSprite from '../contact/CobaltSprite';
import ContactForm from '../contact/ContactForm';
import SocialIcon from '../icons/SocialIcon';
import { useTheme } from '../../context/ThemeContext';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';
import { GRAPHITE_COLORS, PROFILE, type SocialLink } from '../../data/profile';

/* ------------------------------------------------------------------ */
/* Contact — "Let's connect."                                          */
/*                                                                     */
/* Centered title (same as Certifications), then a two-column body:    */
/* the CobaltSprite sits at the top of the left column with the copy   */
/* and bare social links underneath it, while the form starts on the   */
/* same baseline as the sprite — not the title.                        */
/* ------------------------------------------------------------------ */

const LINKS: { id: SocialLink['id']; label: string; href: string }[] = [
  { id: 'email', label: 'Email', href: `mailto:${PROFILE.email}` },
  ...PROFILE.socials.map((s) => ({ id: s.id, label: s.label, href: s.href })),
];

export default function ContactSection() {
  const { isDark } = useTheme();
  const [bgFailed, setBgFailed] = useState(false);
  const [blinkPulse, setBlinkPulse] = useState(0);
  const reduced = usePrefersReducedMotion();

  return (
    <section
      id="contact"
      aria-label="Contact"
      className="relative w-full overflow-clip bg-white text-[#3f3f46] transition-colors duration-300 dark:bg-[#09090b] dark:text-zinc-100"
    >
      {!bgFailed && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 opacity-70 dark:opacity-90">
          <AeroShards
            shardColor={GRAPHITE_COLORS.primary}
            accentColor={GRAPHITE_COLORS.secondary}
            backgroundColor="transparent"
            placement="right"
            lightMode={!isDark}
            material="glass"
            markers="plus"
            count={360}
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

      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 py-[12vh] sm:px-8 sm:py-[13vh] md:px-10 lg:px-12 lg:py-[14vh] xl:px-16 2xl:px-24">
        {/* header — centered, matching the Certifications title */}
        <header className="mx-auto w-full max-w-[1760px] text-center">
          <SectionHeading title="Contact" centered />
          <p className="mx-auto mt-5 max-w-[46ch] text-[15px] leading-[1.6] text-[#71717a] sm:text-base dark:text-zinc-400">
            A short introduction or a project worth discussing? I&rsquo;m listening.
          </p>
        </header>

        <div className="mt-12 grid gap-12 lg:mt-14 lg:grid-cols-12 lg:items-start lg:gap-12 xl:gap-16">
          {/* left: marble first, then the copy + bare links underneath */}
          <div className="flex flex-col items-center text-center lg:col-span-7 lg:items-start lg:text-left">
            <Reveal>
              <div className="aspect-square w-[clamp(13rem,23vw,20rem)]">
                <CobaltSprite
                  background="#09090b"
                  spriteColor="#3f3f46"
                  follow={reduced ? 'off' : 'page'}
                  blink={reduced ? 0 : 10}
                  blinkPulse={blinkPulse}
                  float={reduced ? 0 : 15}
                />
              </div>
            </Reveal>

            <Reveal delay={80} className="mt-7 w-full max-w-xl">
              <div>
                <h3 className="font-[var(--font-display)] text-[clamp(30px,3.4vw,46px)] leading-[1.05] font-bold tracking-[-0.03em] text-[#3f3f46] dark:text-zinc-100">
                  Let&rsquo;s connect.
                </h3>
                <p className="mt-4 text-sm leading-relaxed text-[#71717a] sm:text-base dark:text-zinc-400">
                  Have an idea, a role, or a project in mind? Send a note below or reach me
                  directly on any of these.
                </p>
                <ul className="mt-6 flex flex-wrap items-center justify-center gap-1 lg:justify-start">
                  {LINKS.map((l) => (
                    <li key={l.id}>
                      <a
                        href={l.href}
                        {...(l.href.startsWith('mailto:')
                          ? {}
                          : { target: '_blank', rel: 'noopener noreferrer' })}
                        aria-label={l.label}
                        title={l.label}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#3f3f46] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#3f3f46]/10 hover:text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-[#71717a] dark:text-zinc-300 dark:hover:bg-[#71717a]/20 dark:hover:text-white sm:h-10 sm:w-10"
                      >
                        <SocialIcon id={l.id} />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>

          {/* right: the form starts level with the top of the sprite */}
          <div className="w-full lg:col-span-5">
            <Reveal delay={60}>
              <ContactForm onType={() => setBlinkPulse((n) => n + 1)} />
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

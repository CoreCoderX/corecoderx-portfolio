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
/* Same stage as About: AeroShards graphite field behind, gradient     */
/* veil over it. The left cluster is transparent: the CobaltSprite     */
/* marble sits bare beside the copy, with the social links as bare     */
/* icons (identical to the navbar). Right: the glass contact form —    */
/* a swipe pager of the Email / Telegram pages (see ContactForm).      */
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

      <div className="relative z-10 mx-auto w-full px-5 py-20 sm:px-8 md:px-10 lg:px-12 lg:py-24 xl:px-16 2xl:px-24">
        <div className="grid gap-14 lg:grid-cols-12 lg:items-start lg:gap-12 xl:gap-16">
          {/* left: title, then the marble beside the copy + bare links */}
          <div className="lg:col-span-7">
            <SectionHeading title="Contact" />

            <div className="mt-8 flex flex-wrap items-center gap-x-10 gap-y-8">
              <Reveal className="shrink-0">
                <div className="aspect-square w-[clamp(15rem,24vw,21rem)]">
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

              <Reveal delay={80} className="min-w-[15rem] max-w-md flex-1">
                <div>
                  <h3 className="font-[var(--font-display)] text-[clamp(30px,3.4vw,46px)] leading-[1.05] font-bold tracking-[-0.03em] text-[#3f3f46] dark:text-zinc-100">
                    Let&rsquo;s connect.
                  </h3>
                  <p className="mt-4 text-sm leading-relaxed text-[#71717a] sm:text-base dark:text-zinc-400">
                    A short introduction or a project worth discussing? I&rsquo;m listening.
                  </p>
                  <ul className="mt-6 flex flex-wrap items-center gap-1">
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
          </div>

          {/* right: the glass form (swipe Email / Telegram) */}
          <div className="lg:col-span-5">
            <Reveal delay={60}>
              <ContactForm onType={() => setBlinkPulse((n) => n + 1)} />
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

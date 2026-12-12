import { useRef, useState } from 'react';
import AeroShards from '../reactbits/AeroShards';
import SectionHeading from './SectionHeading';
import Reveal from './Reveal';
import CobaltSprite from '../contact/CobaltSprite';
import ContactForm from '../contact/ContactForm';
import SocialIcon from '../icons/SocialIcon';
import { useTheme } from '../../context/ThemeContext';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';
import useBlockHorizontalSwipe from '../../hooks/useBlockHorizontalSwipe';
import useIsDesktop from '../../hooks/useIsDesktop';
import { PROFILE, SHARD_BACKDROP, type SocialLink } from '../../data/profile';

/* ------------------------------------------------------------------ */
/* Contact — "Let's connect."                                          */
/*                                                                     */
/* Centered title alone (same as Certifications), then ONE contained   */
/* glass panel shaped like a ticket: a perforated break line — a       */
/* column of "+" marks (the same motif as the AeroShards field) with   */
/* semicircular notches biting the panel's top and bottom edges —      */
/* separates the sprite/copy column from the form. On mobile the       */
/* panel stacks as: sprite, form, then "Let's connect." below it.      */
/* ------------------------------------------------------------------ */

const LINKS: { id: SocialLink['id']; label: string; href: string }[] = [
  { id: 'email', label: 'Email', href: `mailto:${PROFILE.email}` },
  ...PROFILE.socials.map((s) => ({ id: s.id, label: s.label, href: s.href })),
];

export default function ContactSection() {
  const { isDark } = useTheme();
  const [bgFailed, setBgFailed] = useState(false);
  const [blinkPulse, setBlinkPulse] = useState(0);
  // the sprite watches the focused field — phones/tablets only; on desktop
  // it keeps following the cursor as before
  const [lookAt, setLookAt] = useState<{ x: number; y: number } | null>(null);
  const reduced = usePrefersReducedMotion();
  const isDesktop = useIsDesktop(1024);
  const sectionRef = useRef<HTMLElement | null>(null);
  // a horizontal swipe here pages the form — it must never hand the gesture
  // to the browser's back / forward navigation
  useBlockHorizontalSwipe(sectionRef);

  /* The sprite never blinks on a timer (blink=0 below); it blinks when
     pulsed — on hover/tap of the sprite itself and on form keystrokes. */
  const pulseBlink = () => setBlinkPulse((n) => n + 1);

  return (
    <section
      ref={sectionRef}
      id="contact"
      aria-label="Contact"
      className="relative w-full overflow-clip bg-white text-[#3f3f46] transition-colors duration-300 dark:bg-[#09090b] dark:text-zinc-100"
    >
      {!bgFailed && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 opacity-90 dark:opacity-100">
          <AeroShards
            {...SHARD_BACKDROP}
            placement="full"
            lightMode={!isDark}
            onError={() => setBgFailed(true)}
          />
        </div>
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-white/20 via-transparent to-white/20 dark:from-[#09090b]/20 dark:via-transparent dark:to-[#09090b]/20"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 py-[10vh] sm:px-8 lg:px-12 lg:py-[11vh] xl:px-16 2xl:px-24">
        {/* header — centered title alone, matching Certifications */}
        <header className="mx-auto w-full max-w-[1760px] text-center">
          <SectionHeading title="Contact" centered />
        </header>

        {/* the panel: sprite/copy column on the left, form on the right,
            separated by the perforated "+" break line */}
        <Reveal className="mt-10 lg:mt-12">
          <div className="relative mx-auto w-full max-w-[1240px] rounded-[28px] shadow-[0_40px_90px_-32px_rgba(9,9,11,0.28)] dark:shadow-[0_40px_90px_-32px_rgba(0,0,0,0.85)]">
            <div
              className="contact-notch relative grid w-full overflow-visible rounded-[28px] border border-[#71717a]/25 bg-gradient-to-br from-white/74 via-white/55 to-white/38 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),inset_0_-1px_0_rgba(9,9,11,0.05)] ring-1 ring-white/40 ring-inset backdrop-blur-md backdrop-saturate-125 lg:grid-cols-12 dark:border-white/10 dark:bg-[#0f0f12]/62 dark:bg-gradient-to-br dark:from-white/[0.06] dark:via-white/[0.035] dark:to-white/[0.02] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.07)] dark:ring-white/[0.06]"
            >
              {/* glass speculars: a diagonal sheen from the top-left and a
                  soft graphite glow pooling behind the sprite column */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-br from-white/10 via-transparent to-transparent dark:from-white/[0.03]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0"
                style={{
                  backgroundImage: isDark
                    ? 'radial-gradient(560px 300px at 18% 0%, rgba(255,255,255,0.05), transparent 70%), radial-gradient(700px 380px at 100% 100%, rgba(0,0,0,0.35), transparent 70%)'
                    : 'radial-gradient(560px 300px at 18% 0%, rgba(113,113,122,0.08), transparent 70%), radial-gradient(700px 380px at 100% 100%, rgba(9,9,11,0.05), transparent 70%)',
                }}
              />

              {/* perforated break line (desktop only): a column of "+"
                  marks — the AeroShards motif. The top/bottom ends are
                  real ticket notches: the plate is masked open in a
                  half-disc and the curved outline alone is drawn above it. */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 z-20 hidden w-[15px] -translate-x-1/2 lg:block"
                style={{ left: '41.6667%' }}
              >
                <div className="absolute inset-0 flex flex-col items-center justify-between py-7">
                  {Array.from({ length: 22 }).map((_, i) => (
                    <span
                      key={i}
                      className="font-[var(--font-mono)] text-[11px] leading-none text-[#71717a]/75 dark:text-zinc-400/90"
                    >
                      +
                    </span>
                  ))}
                </div>
              </div>

              {/* sprite — top of the left column, centered within it */}
              <Reveal className="relative z-10 order-1 flex justify-center px-6 pt-9 sm:px-8 lg:col-span-5 lg:pt-12">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#71717a]/10 blur-3xl dark:bg-white/[0.05]"
                />
                <div
                  className="relative aspect-square w-[clamp(13.5rem,21vw,17rem)]"
                  onPointerEnter={pulseBlink}
                  onPointerDown={pulseBlink}
                >
                  <CobaltSprite
                    background="#09090b"
                    spriteColor="#3f3f46"
                    follow={reduced ? 'off' : 'page'}
                    blink={0}
                    blinkPulse={blinkPulse}
                    lookAt={reduced || isDesktop ? null : lookAt}
                    float={reduced ? 0 : 15}
                    advanced={{ gloss: 0 }}
                  />
                </div>
              </Reveal>

              {/* form — right side of the break line, level with sprite */}
              <Reveal
                delay={60}
                className="relative z-10 order-2 flex flex-col px-5 py-7 sm:px-8 lg:col-span-7 lg:row-span-2 lg:px-10 lg:py-10"
              >
                <ContactForm onType={pulseBlink} onLookAt={setLookAt} />
              </Reveal>

              {/* copy + bare links — under the sprite on desktop,
                  below the form on mobile */}
              {/* on mobile the sprite leads straight into the form: no rules */}
              <Reveal delay={80} className="relative z-10 order-3 px-6 pt-7 pb-9 text-center sm:px-8 lg:col-span-5 lg:pt-6 lg:pb-11">
                <h3 className="font-[var(--font-display)] text-[clamp(28px,2.6vw,38px)] leading-[1.05] font-bold tracking-[-0.03em] text-[#3f3f46] dark:text-zinc-100">
                  Let&rsquo;s connect.
                </h3>
                <p className="mx-auto mt-3.5 max-w-[40ch] text-sm leading-relaxed text-[#71717a] sm:text-[15px] dark:text-zinc-400">
                  A short introduction or a project worth discussing? I&rsquo;m listening. Have
                  an idea you&rsquo;ve been wanting to share? I&rsquo;d love to hear it.
                </p>
                <ul className="mt-6 flex flex-wrap items-center justify-center gap-1">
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
                <div className="mt-5">
                  <a
                    href={`mailto:${PROFILE.email}`}
                    className="font-[var(--font-mono)] text-[11px] tracking-[0.08em] break-all text-[#71717a] transition-colors duration-200 hover:text-[#3f3f46] dark:text-zinc-500 dark:hover:text-zinc-200"
                  >
                    {PROFILE.email}
                  </a>
                  <p className="mt-2 font-[var(--font-mono)] text-[10px] tracking-[0.18em] text-[#71717a]/80 uppercase dark:text-zinc-500">
                    {PROFILE.location}
                  </p>
                </div>
              </Reveal>
            </div>
            {/* notch outlines — above the masked plate so only the curves show */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 z-20 hidden w-0 lg:block"
              style={{ left: '41.6667%' }}
            >
              <svg
                className="absolute top-0 -left-4 h-[17px] w-8 text-[#71717a]/40 dark:text-white/20"
                viewBox="0 0 32 17"
                fill="none"
              >
                <path d="M0.6 0.5A15.4 15.4 0 0 0 31.4 0.5" stroke="currentColor" strokeWidth="1" />
              </svg>
              <svg
                className="absolute bottom-0 -left-4 h-[17px] w-8 rotate-180 text-[#71717a]/40 dark:text-white/20"
                viewBox="0 0 32 17"
                fill="none"
              >
                <path d="M0.6 0.5A15.4 15.4 0 0 0 31.4 0.5" stroke="currentColor" strokeWidth="1" />
              </svg>
            </div>

            {/* notch outlines for the phone break line, which meets the left
                and right edges instead of the top and bottom ones */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 z-20 h-0 lg:hidden"
              style={{ top: 'var(--notch-y, 100%)' }}
            >
              <svg
                className="absolute -top-[22px] left-0 h-11 w-[22px] text-[#71717a]/40 dark:text-white/20"
                viewBox="0 0 22 44"
                fill="none"
              >
                <path d="M21.5 0.6A21 21 0 0 21.5 43.4" stroke="currentColor" strokeWidth="1" />
              </svg>
              <svg
                className="absolute -top-[22px] right-0 h-11 w-[22px] rotate-180 text-[#71717a]/40 dark:text-white/20"
                viewBox="0 0 22 44"
                fill="none"
              >
                <path d="M21.5 0.6A21 21 0 0 21.5 43.4" stroke="currentColor" strokeWidth="1" />
              </svg>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

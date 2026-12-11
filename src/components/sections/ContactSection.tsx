import { useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import { MoveLeft, RotateCcw } from 'lucide-react';
import AeroShards from '../reactbits/AeroShards';
import SectionHeading from './SectionHeading';
import Reveal from './Reveal';
import CobaltSprite from '../contact/CobaltSprite';
import ContactForm from '../contact/ContactForm';
import SocialIcon from '../icons/SocialIcon';
import { useTheme } from '../../context/ThemeContext';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';
import useBlockHorizontalSwipe from '../../hooks/useBlockHorizontalSwipe';
import { GRAPHITE_COLORS, PROFILE, type SocialLink } from '../../data/profile';

/* ------------------------------------------------------------------ */
/* Contact — "Let's connect."                                          */
/*                                                                     */
/* Centered title alone (same as Certifications), then ONE contained   */
/* glass panel shaped like a tear-off ticket (after the Education      */
/* tickets): a perforated vertical seam with edge notches separates   */
/* the left column from the form, and the copy block under the sprite */
/* is a stub — pull it left past the threshold and it tears free      */
/* while the CobaltSprite stays put, gains a "?" over its head, and   */
/* offers a restore-stub control to bring the copy back. On mobile    */
/* the panel stacks as: sprite, form, then "Let's connect." below it. */
/* ------------------------------------------------------------------ */

const LINKS: { id: SocialLink['id']; label: string; href: string }[] = [
  { id: 'email', label: 'Email', href: `mailto:${PROFILE.email}` },
  ...PROFILE.socials.map((s) => ({ id: s.id, label: s.label, href: s.href })),
];

/** Leftward pull (px) past which the stub tears free. */
const TEAR_DISTANCE = 96;
/** Visual limit of the pull (px). */
const MAX_PULL = 130;

export default function ContactSection() {
  const { isDark } = useTheme();
  const [bgFailed, setBgFailed] = useState(false);
  const [blinkPulse, setBlinkPulse] = useState(0);
  const reduced = usePrefersReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  // a horizontal swipe here pages the form — it must never hand the gesture
  // to the browser's back / forward navigation
  useBlockHorizontalSwipe(sectionRef);

  /* The sprite never blinks on a timer (blink=0 below); it blinks when
     pulsed — on hover/tap of the sprite itself and on form keystrokes. */
  const pulseBlink = () => setBlinkPulse((n) => n + 1);

  /* ---- tear-off stub (the copy block under the sprite) -------------- */
  const [torn, setTorn] = useState(false);
  const [pull, setPull] = useState(0);
  const [draggingStub, setDraggingStub] = useState(false);
  const stubDrag = useRef<{ id: number; startX: number } | null>(null);

  const tearStub = () => {
    stubDrag.current = null;
    setDraggingStub(false);
    setPull(0);
    setTorn(true);
    pulseBlink();
  };

  const restoreStub = () => {
    setPull(0);
    setTorn(false);
    pulseBlink();
  };

  const onStubDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (torn) return;
    if ((e.target as HTMLElement).closest('a, button')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    stubDrag.current = { id: e.pointerId, startX: e.clientX };
    setDraggingStub(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* capture is best-effort; move/up still fire on the stub */
    }
  };

  const onStubMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = stubDrag.current;
    if (!d || d.id !== e.pointerId) return;
    setPull(Math.min(MAX_PULL, Math.max(0, d.startX - e.clientX)));
  };

  const endStubDrag = (clientX?: number) => {
    const d = stubDrag.current;
    if (!d) return;
    stubDrag.current = null;
    setDraggingStub(false);
    if (clientX !== undefined && d.startX - clientX >= TEAR_DISTANCE) {
      tearStub();
    } else {
      setPull(0);
    }
  };

  const onStubKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (torn || e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      tearStub();
    }
  };

  const stubStyle: CSSProperties = torn
    ? {
        transform: 'translate(-78%, 34px) rotate(-9deg)',
        opacity: 0,
        transition: reduced
          ? 'none'
          : 'transform 700ms cubic-bezier(0.5, 0, 0.9, 0.4), opacity 480ms ease-in 200ms',
        pointerEvents: 'none',
      }
    : {
        transform: `translateX(${(-pull * 0.45).toFixed(2)}px) rotate(${(-pull * 0.02).toFixed(3)}deg)`,
        transition:
          draggingStub || reduced
            ? 'none'
            : 'transform 320ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 300ms ease',
      };

  return (
    <section
      ref={sectionRef}
      id="contact"
      aria-label="Contact"
      className="relative w-full overflow-clip bg-white text-[#3f3f46] transition-colors duration-300 dark:bg-[#09090b] dark:text-zinc-100"
    >
      {!bgFailed && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 opacity-85 dark:opacity-100">
          <AeroShards
            shardColor={GRAPHITE_COLORS.primary}
            accentColor={GRAPHITE_COLORS.secondary}
            backgroundColor="transparent"
            placement="full"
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
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-white/20 via-transparent to-white/20 dark:from-[#09090b]/20 dark:via-transparent dark:to-[#09090b]/20"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 py-[10vh] sm:px-8 lg:px-12 lg:py-[11vh] xl:px-16 2xl:px-24">
        {/* header — centered title alone, matching Certifications */}
        <header className="mx-auto w-full max-w-[1760px] text-center">
          <SectionHeading title="Contact" centered />
        </header>

        {/* the panel: sprite/copy column on the left, form on the right,
            separated by a perforated ticket seam instead of a divider */}
        <Reveal className="mt-10 lg:mt-12">
          <div className="relative mx-auto grid w-full max-w-[1240px] overflow-hidden rounded-[28px] border border-[#71717a]/25 bg-gradient-to-br from-white/60 via-white/35 to-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),inset_0_-1px_0_rgba(9,9,11,0.05),0_40px_90px_-32px_rgba(9,9,11,0.28)] ring-1 ring-white/50 ring-inset backdrop-blur-xl backdrop-saturate-150 lg:grid-cols-12 dark:border-white/10 dark:bg-[#0f0f12]/45 dark:bg-gradient-to-br dark:from-white/[0.08] dark:via-white/[0.04] dark:to-white/[0.02] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_40px_90px_-32px_rgba(0,0,0,0.85)] dark:ring-white/[0.06]">
            {/* glass speculars: a diagonal sheen from the top-left and a
                soft graphite glow pooling behind the sprite column */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-br from-white/20 via-transparent to-transparent dark:from-white/[0.04]"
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

            {/* perforated ticket seam where the divider used to be:
                a column of punched holes with notches biting the
                panel's top and bottom edges (desktop only) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 z-20 hidden w-[15px] -translate-x-1/2 lg:block"
              style={{ left: '41.6667%' }}
            >
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage: `radial-gradient(circle 2.6px, ${
                    isDark ? 'rgba(255,255,255,0.28)' : 'rgba(113,113,122,0.5)'
                  } 2.6px, transparent 3.4px)`,
                  backgroundSize: '100% 15px',
                  backgroundRepeat: 'repeat-y',
                  backgroundPosition: 'center top',
                }}
              />
              <span className="absolute -top-[12px] left-1/2 h-6 w-6 -translate-x-1/2 rounded-full bg-white ring-1 ring-[#71717a]/20 dark:bg-[#09090b] dark:ring-white/10" />
              <span className="absolute -bottom-[12px] left-1/2 h-6 w-6 -translate-x-1/2 rounded-full bg-white ring-1 ring-[#71717a]/20 dark:bg-[#09090b] dark:ring-white/10" />
            </div>

            {/* sprite — top of the left column, centered within it;
                stays put even when the copy stub below tears away */}
            <Reveal className="relative z-10 order-1 flex justify-center px-6 pt-9 sm:px-8 lg:col-span-5 lg:pt-12">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#71717a]/10 blur-3xl dark:bg-white/[0.05]"
              />
              <div
                className={`relative aspect-square w-[clamp(13.5rem,21vw,17rem)] transition-transform duration-500 ${
                  torn ? '-rotate-3' : 'rotate-0'
                }`}
                onPointerEnter={pulseBlink}
                onPointerDown={pulseBlink}
              >
                <CobaltSprite
                  background="#09090b"
                  spriteColor="#3f3f46"
                  follow={reduced ? 'off' : 'page'}
                  blink={0}
                  blinkPulse={blinkPulse}
                  float={reduced ? 0 : 15}
                  advanced={{ gloss: 0 }}
                />
                {/* puzzled "?" — pops in over the sprite's head once
                    the copy stub has been torn off */}
                <span
                  aria-hidden="true"
                  className={`absolute top-[3%] right-[15%] z-10 grid h-10 w-10 place-items-center rounded-full bg-[#3f3f46] font-[var(--font-display)] text-lg font-bold text-white shadow-[0_10px_24px_-8px_rgba(9,9,11,0.55)] transition-all duration-500 dark:bg-zinc-200 dark:text-[#09090b] ${
                    torn ? 'scale-100 rotate-12 opacity-100' : 'scale-0 -rotate-12 opacity-0'
                  }`}
                  style={{ transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)' }}
                >
                  ?
                </span>
              </div>
            </Reveal>

            {/* form — right side of the perforation, level with sprite */}
            <Reveal
              delay={60}
              className="relative z-10 order-2 flex flex-col border-t border-[#71717a]/15 px-5 py-7 sm:px-8 lg:col-span-7 lg:row-span-2 lg:border-t-0 lg:px-10 lg:py-10 dark:border-white/10"
            >
              <ContactForm onType={pulseBlink} />
            </Reveal>

            {/* copy stub — under the sprite on desktop, below the form on
                mobile; pull it left to tear it off the ticket */}
            <Reveal delay={80} className="relative z-10 order-3 border-t border-[#71717a]/15 px-6 pt-7 pb-9 text-center sm:px-8 lg:col-span-5 lg:border-t-0 lg:pt-6 lg:pb-11 dark:border-white/10">
              <div
                role="button"
                tabIndex={torn ? -1 : 0}
                aria-label="Tear off the connect stub"
                aria-disabled={torn}
                onPointerDown={onStubDown}
                onPointerMove={onStubMove}
                onPointerUp={(e) => endStubDrag(e.clientX)}
                onPointerCancel={() => endStubDrag()}
                onKeyDown={onStubKey}
                style={stubStyle}
                className="touch-pan-y cursor-grab select-none active:cursor-grabbing"
              >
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
                <p className="mt-5 flex items-center justify-center gap-1.5 font-[var(--font-mono)] text-[9px] tracking-[0.18em] text-[#71717a]/70 uppercase dark:text-zinc-500">
                  <MoveLeft className="h-3 w-3" aria-hidden />
                  Pull to tear
                </p>
              </div>

              {/* restore — revealed in the stub's place once torn */}
              <div
                className={`absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 px-6 transition-opacity duration-500 ${
                  torn ? 'visible opacity-100' : 'invisible opacity-0'
                }`}
                style={{ transitionDelay: torn ? '380ms' : '0ms' }}
              >
                <p className="font-[var(--font-mono)] text-[10px] tracking-[0.18em] text-[#71717a] uppercase dark:text-zinc-500">
                  Stub torn off
                </p>
                <button
                  type="button"
                  onClick={restoreStub}
                  tabIndex={torn ? 0 : -1}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-dashed border-[#71717a]/40 px-4 py-2 font-[var(--font-mono)] text-[10px] tracking-[0.16em] text-[#3f3f46] uppercase transition-colors duration-200 hover:bg-[#71717a]/10 focus-visible:ring-2 focus-visible:ring-[#71717a] focus-visible:outline-none dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-white/[0.06]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                  Restore stub
                </button>
              </div>
            </Reveal>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as RPointerEvent,
} from 'react';
import { ArrowRight, Check } from 'lucide-react';

/* ------------------------------------------------------------------ */
/* Contact form — graphite glass card with an Email / Telegram pager.  */
/*                                                                     */
/* One swipe (or one trackpad flick / arrow key) moves exactly one     */
/* page. The track is transform-driven, so the motion is smooth and    */
/* predictable — no hold-and-drag physics.                             */
/*                                                                     */
/* Delivery is INTENTIONALLY A STUB: the UI is complete and validates, */
/* but sending is simulated. Wire the real pipeline here (Resend for   */
/* email, Telegram API for messages, Cloudflare for the endpoint) —    */
/* see deliverContact().                                               */
/* ------------------------------------------------------------------ */

type Channel = 'email' | 'telegram';
type Status = 'idle' | 'sending' | 'sent';
type Fields = { name: string; email: string; message: string };
type Errors = Partial<Record<'email' | 'message', string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PAGES: Channel[] = ['email', 'telegram'];
/* A gentle, even ease: the old quintic curve covered ~70% of the distance in
   the first fifth of the run, which read as a snap followed by a crawl. */
const EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';
const DUR = 560;
const SWIPE_THRESHOLD = 46;

async function deliverContact(payload: { channel: Channel } & Fields): Promise<void> {
  // TODO(owner): replace this stub with the real send —
  //   email    -> Resend
  //   telegram -> Telegram API
  //   transport -> Cloudflare worker / endpoint
  console.info('[contact:stub] deliver', payload);
  await new Promise((r) => setTimeout(r, 700));
}

const chipMuted =
  'font-[var(--font-mono)] text-[9.5px] font-medium tracking-[0.16em] text-[#71717a] uppercase dark:text-zinc-500';
const chipStrong =
  'font-[var(--font-mono)] text-[9.5px] font-medium tracking-[0.16em] text-[#3f3f46] uppercase dark:text-zinc-300';

const inputCls =
  'mt-2 w-full touch-pan-y rounded-xl border border-[#71717a]/25 bg-white/72 px-3.5 py-2.5 text-sm text-[#3f3f46] shadow-[inset_0_1px_2px_rgba(9,9,11,0.05)] placeholder:text-[#71717a]/55 outline-none transition-[border-color,box-shadow,background-color] duration-200 focus:border-[#3f3f46] focus:bg-white focus:ring-2 focus:ring-[#3f3f46]/12 dark:border-[#71717a]/30 dark:bg-white/[0.055] dark:text-zinc-100 dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.25)] dark:placeholder:text-zinc-500 dark:focus:border-zinc-300 dark:focus:bg-white/[0.08] dark:focus:ring-zinc-200/15';

const errorCls = 'mt-2 flex items-start gap-1.5 text-[11px] leading-snug text-[#3f3f46] dark:text-zinc-300';

const IDS: Record<Channel, Record<keyof Fields, string>> = {
  email: { name: 'contact-name', email: 'contact-email', message: 'contact-message' },
  telegram: { name: 'contact-tg-name', email: 'contact-tg-email', message: 'contact-tg-message' },
};

export interface ContactFormProps {
  /** Fires on every keystroke — the sprite blinks in time with the typing. */
  onType?: () => void;
  /** The focused field's centre (client px) so the sprite can watch it; null on blur. */
  onLookAt?: (point: { x: number; y: number } | null) => void;
}

export default function ContactForm({ onType, onLookAt }: ContactFormProps) {
  const [page, setPage] = useState(0);
  const pageRef = useRef(0);
  const [fields, setFields] = useState<Record<Channel, Fields>>({
    email: { name: '', email: '', message: '' },
    telegram: { name: '', email: '', message: '' },
  });
  const [errors, setErrors] = useState<Record<Channel, Errors>>({ email: {}, telegram: {} });
  const [status, setStatus] = useState<Status>('idle');

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  // the phone break line; its own offset inside the panel feeds the notch mask
  const rowRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const row = rowRef.current;
    const plate = row?.closest('.contact-notch') as HTMLElement | null;
    if (!row || !plate) return;
    let raf = 0;
    const place = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = row.getBoundingClientRect();
        const p = plate.getBoundingClientRect();
        if (p.height > 0) plate.style.setProperty('--notch-y', `${r.top + r.height / 2 - p.top}px`);
      });
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(plate);
    ro.observe(row);
    window.addEventListener('resize', place);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('resize', place);
    };
  }, []);
  const widthRef = useRef(0);
  const swipeGuard = useRef(false);
  const gesture = useRef<{ x: number; y: number } | null>(null);
  const stepRef = useRef<(d: number) => void>(() => {});

  /* ---- sprite gaze ----------------------------------------------------
     While a field is focused, report its centre so the sprite looks at
     what you're typing in (the typing blink pulse is separate). Scroll
     and resize re-report so the point tracks the field. */
  const focusedRef = useRef<HTMLElement | null>(null);
  const lastLookRef = useRef<{ x: number; y: number } | null>(null);
  const lookCbRef = useRef(onLookAt);
  useEffect(() => {
    lookCbRef.current = onLookAt;
  }, [onLookAt]);

  const emitLook = () => {
    const el = focusedRef.current;
    if (!el || !el.isConnected) return;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;
    const pt = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    const last = lastLookRef.current;
    if (last && Math.abs(last.x - pt.x) < 1 && Math.abs(last.y - pt.y) < 1) return;
    lastLookRef.current = pt;
    lookCbRef.current?.(pt);
  };
  const clearLook = () => {
    focusedRef.current = null;
    if (lastLookRef.current) {
      lastLookRef.current = null;
      lookCbRef.current?.(null);
    }
  };

  useEffect(() => {
    const onScrollOrResize = () => emitLook();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
      clearLook();
    };
    // emitLook/clearLook read refs only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onFieldFocus = (e: { target: EventTarget }) => {
    const t = e.target as HTMLElement;
    if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA') {
      focusedRef.current = t;
      emitLook();
    }
  };
  const onFieldBlur = (e: { target: EventTarget }) => {
    if (focusedRef.current === (e.target as HTMLElement)) clearLook();
  };

  const offsetFor = (p: number) => -p * widthRef.current;
  const applyOffset = (animate: boolean) => {
    const t = trackRef.current;
    if (!t) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    t.style.transition = animate && !reduce ? `transform ${DUR}ms ${EASE}` : 'none';
    t.style.transform = `translate3d(${offsetFor(pageRef.current)}px, 0, 0)`;
  };

  const goTo = (p: number, animate = true) => {
    const target = Math.max(0, Math.min(PAGES.length - 1, p));
    if (target === pageRef.current) {
      applyOffset(animate);
      return;
    }
    pageRef.current = target;
    setPage(target);
    applyOffset(animate);
  };
  stepRef.current = (d: number) => goTo(pageRef.current + d);

  /* measure + keep the track aligned on resize */
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const measure = () => {
      widthRef.current = vp.clientWidth;
      applyOffset(false);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(vp);
    measure();
    return () => ro.disconnect();
    // applyOffset reads refs only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* horizontal trackpad flick = one page */
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    let lock = 0;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 10) return;
      e.preventDefault();
      const now = performance.now();
      if (now - lock < 420) return;
      lock = now;
      stepRef.current(e.deltaX > 0 ? 1 : -1);
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, []);

  const channel = PAGES[page];

  const set = (ch: Channel, k: keyof Fields) => (e: { target: { value: string } }) => {
    onType?.();
    setFields((f) => ({ ...f, [ch]: { ...f[ch], [k]: e.target.value } }));
    if (errors[ch][k as keyof Errors]) {
      setErrors((prev) => ({ ...prev, [ch]: { ...prev[ch], [k]: undefined } }));
    }
  };

  const onSubmit = (ch: Channel) => async (e: FormEvent) => {
    e.preventDefault();
    if (status === 'sending') return;
    const f = fields[ch];
    const next: Errors = {};
    if (ch === 'email') {
      if (!f.email.trim()) next.email = 'Required — where should I reply?';
      else if (!EMAIL_RE.test(f.email.trim())) next.email = 'That address looks off';
    }
    if (!f.message.trim()) next.message = 'Required — say hello first';
    setErrors((prev) => ({ ...prev, [ch]: next }));
    if (Object.keys(next).length > 0) return;
    setStatus('sending');
    await deliverContact({ channel: ch, ...f });
    setStatus('sent');
  };

  /* ---- one swipe left or right = one page ---------------------------
     The gesture starts on the whole form card, not just the pager
     viewport, and the release is tracked on window so a swipe that
     ends outside the card still counts. Touch/pen swipes may start on
     a field (a tap there still just focuses it — nothing is prevented);
     mouse drags on fields/buttons keep their native meaning (text
     selection, click), so only mouse drags on empty areas page. */
  const cleanupRef = useRef<(() => void) | null>(null);

  const onPointerDown = (e: RPointerEvent<HTMLElement>) => {
    if (e.button !== 0 || status === 'sending') return;
    const el = e.target as HTMLElement;
    if (el.closest('button, a, select')) return;
    if (e.pointerType === 'mouse' && el.closest('input, textarea, label')) return;

    // a tap on a field engages the sprite's gaze even before focus lands
    const field = el.closest('input, textarea');
    if (field) {
      focusedRef.current = field as HTMLElement;
      emitLook();
    }

    const g = { x: e.clientX, y: e.clientY };
    gesture.current = g;

    function detach() {
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('blur', onCancel);
      if (cleanupRef.current === detach) cleanupRef.current = null;
    }
    function onCancel() {
      detach();
      if (gesture.current === g) gesture.current = null;
    }
    function onUp(ev: PointerEvent) {
      detach();
      if (gesture.current !== g) return;
      gesture.current = null;
      const dx = ev.clientX - g.x;
      const dy = ev.clientY - g.y;
      if (Math.abs(dx) > SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy) * 1.15) {
        swipeGuard.current = true;
        window.setTimeout(() => {
          swipeGuard.current = false;
        }, 80);
        stepRef.current(dx < 0 ? 1 : -1);
      }
    }

    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('blur', onCancel);
    cleanupRef.current = detach;
  };

  useEffect(
    () => () => {
      cleanupRef.current?.();
    },
    [],
  );

  /* ------------------------------- fields ------------------------------- */

  const pageFields = (ch: Channel) => {
    const err = errors[ch];
    return (
      <div className="flex flex-1 flex-col gap-4">
        <div>
          <div className="flex items-center justify-between gap-3">
            <label htmlFor={IDS[ch].name} className="text-[13px] font-medium text-[#3f3f46] dark:text-zinc-200">
              Name <span className="font-normal text-[#71717a] dark:text-zinc-500">(optional)</span>
            </label>
            <span className={chipMuted}>01</span>
          </div>
          <input
            id={IDS[ch].name}
            type="text"
            autoComplete="name"
            value={fields[ch].name}
            onChange={set(ch, 'name')}
            placeholder="What should I call you?"
            className={inputCls}
          />
        </div>

        {ch === 'email' && (
          <div>
            <div className="flex items-center justify-between gap-3">
              <label htmlFor={IDS[ch].email} className="text-[13px] font-medium text-[#3f3f46] dark:text-zinc-200">
                Email <span className="text-[#3f3f46] dark:text-zinc-300">*</span>
              </label>
              <span className={err.email ? chipStrong : chipMuted}>
                {err.email ? 'Check' : '02'}
              </span>
            </div>
            <input
              id={IDS[ch].email}
              type="email"
              autoComplete="email"
              value={fields[ch].email}
              onChange={set(ch, 'email')}
              aria-invalid={err.email ? true : undefined}
              placeholder="you@example.com"
              className={`${inputCls} ${
                err.email
                  ? 'border-[#3f3f46]/50 focus:border-[#3f3f46] dark:border-zinc-300/50'
                  : ''
              }`}
            />
            {err.email && (
              <p role="alert" className={errorCls}>
                <span aria-hidden className="font-[var(--font-mono)]">×</span>
                {err.email}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-none flex-col">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor={IDS[ch].message} className="text-[13px] font-medium text-[#3f3f46] dark:text-zinc-200">
              Message <span className="text-[#3f3f46] dark:text-zinc-300">*</span>
            </label>
            <span className={err.message ? chipStrong : chipMuted}>
              {err.message ? 'Check' : ch === 'email' ? '03' : '02'}
            </span>
          </div>
          <textarea
            id={IDS[ch].message}
            rows={4}
            value={fields[ch].message}
            onChange={set(ch, 'message')}
            aria-invalid={err.message ? true : undefined}
            placeholder="A short introduction, an idea, or a project worth discussing…"
            className={`${inputCls} h-[176px] flex-none resize-none ${
              err.message
                ? 'border-[#3f3f46]/50 focus:border-[#3f3f46] dark:border-zinc-300/50'
                : ''
            }`}
          />
          {err.message && (
            <p role="alert" className={errorCls}>
              <span aria-hidden className="font-[var(--font-mono)]">×</span>
              {err.message}
            </p>
          )}
        </div>
      </div>
    );
  };

  /* mobile: the send button is the one action, centred under the fields */
  const cta = (ch: Channel) => (
    <div className="mt-7 flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
      <p className="font-[var(--font-mono)] text-[10px] tracking-[0.14em] text-[#71717a] uppercase dark:text-zinc-500">
        {ch === 'email' ? 'Direct email' : 'Telegram DM'}
        <span aria-hidden className="mx-1.5">·</span>
        * required
      </p>
      <button
        type="submit"
        disabled={status === 'sending'}
        className="group/cta inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#3f3f46] pr-1.5 pl-4 text-[13px] font-medium text-white transition-colors duration-200 hover:bg-black focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3f3f46] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70 sm:w-auto dark:bg-zinc-200 dark:text-[#09090b] dark:hover:bg-white dark:focus-visible:ring-zinc-200"
      >
        {status === 'sending' ? 'Sending…' : ch === 'email' ? 'Send message' : 'Send on Telegram'}
        <span
          aria-hidden
          className="grid h-7 w-7 place-items-center rounded-full bg-white text-[#3f3f46] transition-transform duration-300 group-hover/cta:translate-x-0.5 dark:bg-[#09090b] dark:text-zinc-100"
        >
          {status === 'sending' ? (
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />
          ) : (
            <ArrowRight className="h-3.5 w-3.5" />
          )}
        </span>
      </button>
    </div>
  );

  /* ------------------------------ embedded ------------------------------ */
  /* The form renders borderless inside the Contact panel (the panel owns */
  /* the frame); it stretches to fill its cell so the CTA row and the     */
  /* page dots sit at the panel's bottom edge, level with the copy.       */

  return (
    <article
      className="touch-pan-y relative mx-auto flex w-full max-w-[34rem] flex-1 flex-col"
      onPointerDown={onPointerDown}
      onFocus={onFieldFocus}
      onBlur={onFieldBlur}
    >
      {/* mono header row */}
      <div className="relative z-10 flex items-center gap-3 font-[var(--font-mono)] text-[10.5px] font-medium tracking-[0.18em] text-[#71717a] uppercase dark:text-zinc-400">
        <span>{String(page + 1).padStart(2, '0')}</span>
        <span aria-hidden className="h-px w-6 bg-[#71717a]/40" />
        <span aria-hidden>+</span>
        <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-[#71717a]/30 to-transparent" />
        <span>{channel === 'email' ? 'Email form' : 'Telegram form'}</span>
      </div>

      {status === 'sent' ? (
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center py-10 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-[#3f3f46] text-white dark:bg-zinc-200 dark:text-[#09090b]">
            <Check className="h-5 w-5" />
          </span>
          <h3 className="mt-6 font-[var(--font-display)] text-3xl font-bold tracking-[-0.03em] text-[#3f3f46] dark:text-zinc-100">
            Message sent.
          </h3>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-[#71717a] dark:text-zinc-400">
            Thanks for reaching out — I usually reply within a day or two.
          </p>
          <button
            type="button"
            onClick={() => {
              setFields((f) => ({ ...f, [channel]: { name: '', email: '', message: '' } }));
              setErrors((prev) => ({ ...prev, [channel]: {} }));
              setStatus('idle');
            }}
            className="mt-8 inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#71717a]/30 px-5 py-2.5 text-sm font-medium text-[#3f3f46] transition-colors duration-200 hover:border-[#3f3f46] hover:bg-[#3f3f46] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#71717a] dark:border-[#71717a]/35 dark:text-zinc-200 dark:hover:border-zinc-100 dark:hover:bg-zinc-100 dark:hover:text-[#09090b]"
          >
            Send another message
          </button>
        </div>
      ) : (
        <div className="relative z-10 mt-6 flex flex-1 flex-col">
          <div
            ref={viewportRef}
            role="group"
            aria-label="Contact channel — swipe horizontally between Email and Telegram"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') {
                e.preventDefault();
                stepRef.current(-1);
              } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                stepRef.current(1);
              }
            }}
            className="touch-pan-y flex-1 select-none overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-[#71717a] focus-visible:ring-offset-4 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#09090b]"
          >
            <div ref={trackRef} className="flex h-full items-stretch">
              {PAGES.map((ch) => (
                <div key={ch} className="flex h-full w-full shrink-0 flex-col">
                  <form onSubmit={onSubmit(ch)} noValidate className="flex min-h-[420px] flex-1 flex-col px-0.5 py-0.5">
                    {pageFields(ch)}
                    {cta(ch)}
                  </form>
                </div>
              ))}
            </div>
          </div>

          {/* perforated break line (phones): the desktop "+" column laid on
              its side, cutting through the panel's left and right edges just
              under the form. index.css masks those notches open. */}
          <div
            ref={rowRef}
            aria-hidden
            className="relative mt-6 flex h-[15px] w-full items-center justify-between overflow-visible px-2 lg:hidden"
          >
            {Array.from({ length: 15 }).map((_, i) => (
              <span
                key={i}
                className="font-[var(--font-mono)] text-[11px] leading-none text-[#71717a]/75 dark:text-zinc-400/90"
              >
                +
              </span>
            ))}
          </div>

          {/* page indicator — also clickable for keyboard/screen-reader users */}
          <div className="mt-4 flex items-center justify-center gap-3">
            {PAGES.map((ch, i) => (
              <button
                key={ch}
                type="button"
                onClick={() => {
                  if (swipeGuard.current) return;
                  goTo(i);
                }}
                aria-label={`Show ${ch} form`}
                aria-current={page === i ? 'true' : undefined}
                className="group/dot inline-flex cursor-pointer items-center gap-2 rounded-full px-1 py-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#71717a]"
              >
                <span
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    page === i
                      ? 'w-5 bg-[#3f3f46] dark:bg-zinc-200'
                      : 'w-1.5 bg-[#71717a]/35 group-hover/dot:bg-[#71717a]/60 dark:bg-zinc-500/50'
                  }`}
                />
                <span
                  className={`font-[var(--font-mono)] text-[9px] tracking-[0.16em] uppercase transition-colors duration-200 ${
                    page === i
                      ? 'text-[#3f3f46] dark:text-zinc-200'
                      : 'text-[#71717a]/70 dark:text-zinc-500'
                  }`}
                >
                  {ch}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

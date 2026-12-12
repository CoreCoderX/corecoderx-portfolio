import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as RPointerEvent,
} from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { buildMailtoUrl } from '../../utils/mailto';
import { PROFILE } from '../../data/profile';

/* ------------------------------------------------------------------ */
/* Contact form — solid card with an Email / Telegram pager.           */
/*                                                                     */
/* One swipe (or one trackpad flick / arrow key) moves exactly one     */
/* page. The track is transform-driven, so the motion is smooth and    */
/* predictable — no hold-and-drag physics.                             */
/*                                                                     */
/* Email page: no backend delivery. "Open Email App" composes a      */
/* mailto: draft (subject + message) in the visitor's own email app;  */
/* the visitor sends it themselves, so this page never shows a        */
/* "sent" state. Telegram page: real delivery via the Cloudflare      */
/* Worker in api-worker/ (Telegram Bot API) using VITE_CONTACT_API_URL,*/
/* with an Idempotency-Key reused on uncertain-network retries and a  */
/* hidden honeypot field that traps bots.                             */
/* ------------------------------------------------------------------ */

type Channel = 'email' | 'telegram';
type Status = 'idle' | 'sending' | 'sent';
type Fields = { name: string; subject: string; message: string };
type Errors = Partial<Record<'subject' | 'message', string>>;

const PAGES: Channel[] = ['email', 'telegram'];
/* A gentle, even ease: the old quintic curve covered ~70% of the distance in
   the first fifth of the run, which read as a snap followed by a crawl. */
const EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';
const DUR = 560;
const SWIPE_THRESHOLD = 46;

/**
 * AbortSignal.timeout with a fallback for engines that lack it
 * (older Safari): a manual controller + timer, always cleared afterwards.
 */
function timeoutSignal(ms: number): { signal: AbortSignal; cancel: () => void } {
  if (typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal) {
    return { signal: AbortSignal.timeout(ms), cancel: () => {} };
  }
  const controller = new AbortController();
  const id = window.setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, cancel: () => window.clearTimeout(id) };
}

class ContactDeliveryError extends Error {
  code: string;
  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

/**
 * Send a Telegram message via the contact Worker. Resolves only when the
 * Worker confirms Telegram accepted it; throws ContactDeliveryError
 * otherwise (callers keep the visitor's input and offer a retry).
 */
async function deliverTelegram(payload: {
  name: string;
  message: string;
  website: string;
  idempotencyKey: string;
}): Promise<void> {
  const base = ((import.meta.env.VITE_CONTACT_API_URL as string | undefined) ?? '')
    .trim()
    .replace(/\/+$/, '');
  if (!base) throw new ContactDeliveryError('unavailable');

  let res: Response;
  const timeout = timeoutSignal(12000);
  try {
    res = await fetch(`${base}/contact/telegram`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': payload.idempotencyKey,
      },
      body: JSON.stringify({
        name: payload.name.trim(),
        message: payload.message.trim(),
        website: payload.website,
      }),
      signal: timeout.signal,
    });
  } catch {
    throw new ContactDeliveryError('network');
  } finally {
    timeout.cancel();
  }

  let data: { ok?: boolean; code?: string } | null = null;
  try {
    data = (await res.json()) as { ok?: boolean; code?: string };
  } catch {
    /* non-JSON error body */
  }
  if (!res.ok || !data?.ok) {
    throw new ContactDeliveryError(typeof data?.code === 'string' ? data.code : `http_${res.status}`);
  }
}

function newIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  let key = 'idem-';
  for (let i = 0; i < 32; i++) key += Math.floor(Math.random() * 16).toString(16);
  return key;
}

const chipMuted =
  'font-[var(--font-mono)] text-[9.5px] font-medium tracking-[0.16em] text-[#71717a] uppercase dark:text-zinc-500';
const chipStrong =
  'font-[var(--font-mono)] text-[9.5px] font-medium tracking-[0.16em] text-[#3f3f46] uppercase dark:text-zinc-300';

const inputCls =
  'mt-2 w-full touch-pan-y rounded-xl border border-[#71717a]/30 bg-white px-3.5 py-2.5 text-sm text-[#3f3f46] placeholder:text-[#71717a]/55 outline-none transition-[border-color,box-shadow,background-color] duration-200 focus:border-[#3f3f46] focus:ring-2 focus:ring-[#3f3f46]/12 dark:border-[#71717a]/30 dark:bg-[#1b1b1f] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-300 dark:focus:bg-[#222228] dark:focus:ring-zinc-200/15';

const errorCls = 'mt-2 flex items-start gap-1.5 text-[11px] leading-snug text-[#3f3f46] dark:text-zinc-300';

const IDS: Record<Channel, Record<keyof Fields, string>> = {
  email: { name: 'contact-name', subject: 'contact-subject', message: 'contact-message' },
  telegram: { name: 'contact-tg-name', subject: 'contact-tg-subject', message: 'contact-tg-message' },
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
    email: { name: '', subject: '', message: '' },
    telegram: { name: '', subject: '', message: '' },
  });
  const [errors, setErrors] = useState<Record<Channel, Errors>>({ email: {}, telegram: {} });
  const [status, setStatus] = useState<Status>('idle');
  // true briefly while the visitor's email app is opening (guards double-taps)
  const [opening, setOpening] = useState(false);
  const openingTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(openingTimer.current), []);
  // hidden honeypot value, Telegram page only (real users never see it)
  const [honeypot, setHoneypot] = useState('');
  // Telegram delivery failure message (input is preserved for retry)
  const [submitError, setSubmitError] = useState<string | null>(null);
  // one idempotency key per Telegram payload: reused on retry, replaced on edit/success
  const idemRef = useRef<{ key: string; fingerprint: string } | null>(null);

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
    // The viewport unmounts while the sent screen shows, so this must
    // re-run when it remounts (e.g. "Send another message") — otherwise
    // the fresh track never gets its offset applied and the wrong page
    // (dimmed/scaled) shows while state says Telegram.
    if (status === 'sent') return;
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
  }, [status]);

  /* horizontal trackpad flick = one page */
  useEffect(() => {
    if (status === 'sent') return; // viewport is unmounted in that branch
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
  }, [status]);

  const channel = PAGES[page];

  const set = (ch: Channel, k: keyof Fields) => (e: { target: { value: string } }) => {
    onType?.();
    setFields((f) => ({ ...f, [ch]: { ...f[ch], [k]: e.target.value } }));
    if (errors[ch][k as keyof Errors]) {
      setErrors((prev) => ({ ...prev, [ch]: { ...prev[ch], [k]: undefined } }));
    }
    if (ch === 'telegram' && submitError) setSubmitError(null);
  };

  /**
   * Email page action: open the visitor's email app with a prefilled draft.
   * Delivery is never claimed — the visitor sends it from their own app.
   * The form keeps its contents so the draft can be adjusted and reopened.
   */
  const openEmailDraft = (f: Fields) => {
    if (opening) return;
    const recipient =
      ((import.meta.env.VITE_CONTACT_EMAIL as string | undefined) ?? '').trim() || PROFILE.email;
    const body = f.name.trim() ? `${f.message.trim()}\n\n— ${f.name.trim()}` : f.message.trim();
    const url = buildMailtoUrl({ to: recipient, subject: f.subject.trim(), body });
    setOpening(true);
    window.clearTimeout(openingTimer.current);
    openingTimer.current = window.setTimeout(() => setOpening(false), 1600);
    window.location.href = url;
  };

  const onSubmit = (ch: Channel) => async (e: FormEvent) => {
    e.preventDefault();
    if (status === 'sending') return;
    const f = fields[ch];
    const next: Errors = {};
    if (ch === 'email') {
      if (!f.subject.trim()) next.subject = 'Required — give it a subject';
      else if (f.subject.trim().length > 150) next.subject = 'A bit long — trim it to 150 characters';
    }
    if (!f.message.trim()) next.message = 'Required — say hello first';
    else if (f.message.trim().length > 2000) next.message = 'A bit long — trim it to 2,000 characters';
    setErrors((prev) => ({ ...prev, [ch]: next }));
    if (Object.keys(next).length > 0) return;

    if (ch === 'email') {
      openEmailDraft(f);
      return;
    }

    setSubmitError(null);
    setStatus('sending');

    const fingerprint = JSON.stringify({
      name: f.name.trim(),
      message: f.message.trim(),
      website: honeypot,
    });
    let idem = idemRef.current;
    if (!idem || idem.fingerprint !== fingerprint) {
      idem = { key: newIdempotencyKey(), fingerprint };
      idemRef.current = idem;
    }

    try {
      await deliverTelegram({
        name: f.name,
        message: f.message,
        website: honeypot,
        idempotencyKey: idem.key,
      });
      idemRef.current = null;
      setStatus('sent');
    } catch (err) {
      // Input stays put so the visitor can retry. Same payload reuses the
      // same idempotency key, so an uncertain-network retry cannot resend.
      setStatus('idle');
      const code = err instanceof ContactDeliveryError ? err.code : '';
      setSubmitError(
        code === 'rate_limited'
          ? "You've sent a few messages recently — please wait a little while and try again."
          : "Couldn't send just now — please try again in a moment.",
      );
    }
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
        {/* honeypot (Telegram page only — it never submits to a server on
            the email page): invisible to people, bots get silently dropped */}
        {ch === 'telegram' && (
          <div aria-hidden="true" className="sr-only">
            <label>
              Website
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </label>
          </div>
        )}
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
            maxLength={100}
            value={fields[ch].name}
            onChange={set(ch, 'name')}
            placeholder="What should I call you?"
            className={inputCls}
          />
        </div>

        {ch === 'email' && (
          <div>
            <div className="flex items-center justify-between gap-3">
              <label htmlFor={IDS[ch].subject} className="text-[13px] font-medium text-[#3f3f46] dark:text-zinc-200">
                Subject <span className="text-[#3f3f46] dark:text-zinc-300">*</span>
              </label>
              <span className={err.subject ? chipStrong : chipMuted}>
                {err.subject ? 'Check' : '02'}
              </span>
            </div>
            <input
              id={IDS[ch].subject}
              type="text"
              maxLength={150}
              value={fields[ch].subject}
              onChange={set(ch, 'subject')}
              aria-invalid={err.subject ? true : undefined}
              placeholder="What's this about?"
              className={`${inputCls} ${
                err.subject
                  ? 'border-[#3f3f46]/50 focus:border-[#3f3f46] dark:border-zinc-300/50'
                  : ''
              }`}
            />
            {err.subject && (
              <p role="alert" className={errorCls}>
                <span aria-hidden className="font-[var(--font-mono)]">×</span>
                {err.subject}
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
            maxLength={2000}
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
    <div className="mt-7">
      {ch === 'telegram' && submitError && (
        <p role="alert" className={`${errorCls} -mt-3 mb-3`}>
          <span aria-hidden className="font-[var(--font-mono)]">×</span>
          {submitError}
        </p>
      )}
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
        <p className="font-[var(--font-mono)] text-[10px] tracking-[0.14em] text-[#71717a] uppercase dark:text-zinc-500">
          {ch === 'email' ? 'Opens your email app' : 'Telegram DM'}
          <span aria-hidden className="mx-1.5">·</span>
          * required
        </p>
        <button
          type="submit"
          disabled={ch === 'email' ? opening : status === 'sending'}
          className="group/cta inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#3f3f46] pr-1.5 pl-4 text-[13px] font-medium text-white transition-colors duration-200 hover:bg-black focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3f3f46] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70 sm:w-auto dark:bg-zinc-200 dark:text-[#09090b] dark:hover:bg-white dark:focus-visible:ring-zinc-200"
        >
          {ch === 'email'
            ? opening
              ? 'Opening…'
              : 'Open Email App'
            : status === 'sending'
              ? 'Sending…'
              : 'Send on Telegram'}
          <span
            aria-hidden
            className="grid h-7 w-7 place-items-center rounded-full bg-white text-[#3f3f46] transition-transform duration-300 group-hover/cta:translate-x-0.5 dark:bg-[#09090b] dark:text-zinc-100"
          >
            {ch === 'telegram' && status === 'sending' ? (
              <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />
            ) : (
              <ArrowRight className="h-3.5 w-3.5" />
            )}
          </span>
        </button>
      </div>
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
              setFields((f) => ({ ...f, [channel]: { name: '', subject: '', message: '' } }));
              setErrors((prev) => ({ ...prev, [channel]: {} }));
              setHoneypot('');
              setSubmitError(null);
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
            className="touch-pan-y flex-1 select-none overflow-hidden rounded-[20px] outline-none focus-visible:ring-2 focus-visible:ring-[#71717a] focus-visible:ring-offset-4 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#09090b]"
          >
            <div ref={trackRef} className="flex h-full items-stretch will-change-transform">
              {PAGES.map((ch, i) => (
                <div
                  key={ch}
                  className={`flex h-full w-full shrink-0 flex-col transition-[opacity,transform] duration-[560ms] ease-[cubic-bezier(0.4,0,0.2,1)] ${
                    page === i ? 'scale-100 opacity-100' : 'scale-[0.98] opacity-30'
                  }`}
                >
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

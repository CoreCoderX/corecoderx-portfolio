import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as RPointerEvent,
} from 'react';
import { ArrowRight, Check } from 'lucide-react';

/* ------------------------------------------------------------------ */
/* Contact form — glass card with a swipeable Email / Telegram pager.  */
/*                                                                     */
/* The two pages are navigated by horizontal drag / touch swipe only   */
/* (two dots at the bottom show the current page), matching the        */
/* certificate strip's plain-swipe rule — no tab buttons, no autoplay. */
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

async function deliverContact(payload: { channel: Channel } & Fields): Promise<void> {
  // TODO(owner): replace this stub with the real send —
  //   email    -> Resend
  //   telegram -> Telegram API
  //   transport -> Cloudflare worker / endpoint
  console.info('[contact:stub] deliver', payload);
  await new Promise((r) => setTimeout(r, 700));
}

const CHIPS = {
  optional:
    'font-[var(--font-mono)] text-[10px] font-medium tracking-[0.18em] text-[#71717a] uppercase dark:text-zinc-500',
  required:
    'font-[var(--font-mono)] text-[10px] font-medium tracking-[0.18em] text-[#3f3f46] uppercase dark:text-zinc-300',
} as const;

const inputCls =
  'w-full select-text rounded-2xl border border-[#71717a]/30 bg-white/80 px-4 py-3 text-sm text-[#3f3f46] placeholder:text-[#71717a]/60 outline-none transition-colors duration-200 focus:border-[#3f3f46] focus:ring-2 focus:ring-[#3f3f46]/20 dark:border-[#71717a]/35 dark:bg-[#09090b]/60 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-200 dark:focus:ring-zinc-200/20';

const IDS: Record<Channel, Record<keyof Fields, string>> = {
  email: { name: 'contact-name', email: 'contact-email', message: 'contact-message' },
  telegram: { name: 'contact-tg-name', email: 'contact-tg-email', message: 'contact-tg-message' },
};

export interface ContactFormProps {
  /** Fires on every keystroke — the sprite blinks in time with the typing. */
  onType?: () => void;
}

export default function ContactForm({ onType }: ContactFormProps) {
  const [page, setPage] = useState(0);
  const [fields, setFields] = useState<Record<Channel, Fields>>({
    email: { name: '', email: '', message: '' },
    telegram: { name: '', email: '', message: '' },
  });
  const [errors, setErrors] = useState<Record<Channel, Errors>>({ email: {}, telegram: {} });
  const [status, setStatus] = useState<Status>('idle');

  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef(0);
  const dragRef = useRef({ active: false, pid: -1, startX: 0, dx: 0, w: 0, lastX: 0, lastT: 0, v: 0 });

  const applyOffset = (px: number, animate: boolean) => {
    const t = trackRef.current;
    if (!t) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    t.style.transition = animate && !reduce ? 'transform 320ms cubic-bezier(0.65,0,0.35,1)' : 'none';
    t.style.transform = `translate3d(${px}px, 0, 0)`;
  };

  const goTo = (p: number, animate = true) => {
    const vp = viewportRef.current;
    const target = Math.max(0, Math.min(PAGES.length - 1, p));
    pageRef.current = target;
    setPage(target);
    if (vp) applyOffset(-target * vp.clientWidth, animate);
  };

  useEffect(() => {
    const onResize = () => {
      const vp = viewportRef.current;
      if (vp) applyOffset(-pageRef.current * vp.clientWidth, false);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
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

  /* ---- swipe (plain drag / touch, the certificate strip's rule) ---- */

  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || status === 'sending') return;
    const el = e.target as HTMLElement;
    // never steal a press from the fields themselves
    if (el.closest('input, textarea, button, a, select, label')) return;
    e.preventDefault();
    const vp = e.currentTarget;
    const d = dragRef.current;
    d.active = true;
    d.pid = e.pointerId;
    d.startX = e.clientX;
    d.dx = 0;
    d.w = vp.clientWidth;
    d.lastX = e.clientX;
    d.lastT = performance.now();
    d.v = 0;
    vp.setPointerCapture(e.pointerId);
    const t = trackRef.current;
    if (t) t.style.transition = 'none';
  };

  const onPointerMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;
    const now = performance.now();
    const dt = Math.max(1, now - d.lastT);
    d.v = (e.clientX - d.lastX) / dt;
    d.lastX = e.clientX;
    d.lastT = now;
    d.dx = e.clientX - d.startX;
    let x = -pageRef.current * d.w + d.dx;
    const min = -(PAGES.length - 1) * d.w;
    if (x > 0) x *= 0.3;
    if (x < min) x = min + (x - min) * 0.3;
    applyOffset(x, false);
  };

  const finishDrag = (e: RPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;
    d.active = false;
    try {
      e.currentTarget.releasePointerCapture(d.pid);
    } catch {
      /* already released */
    }
    const flick = Math.abs(d.v) > 0.45;
    const step =
      d.dx < -d.w * 0.22 || (flick && d.v < 0) ? 1 : d.dx > d.w * 0.22 || (flick && d.v > 0) ? -1 : 0;
    goTo(pageRef.current + step);
  };

  /* ------------------------------- fields ------------------------------- */

  const pageFields = (ch: Channel) => {
    const err = errors[ch];
    return (
      <div className="space-y-5">
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor={IDS[ch].name} className="text-sm font-medium text-[#3f3f46] dark:text-zinc-200">
              Name
            </label>
            <span className={CHIPS.optional}>Optional</span>
          </div>
          <input
            id={IDS[ch].name}
            type="text"
            autoComplete="name"
            value={fields[ch].name}
            onChange={set(ch, 'name')}
            placeholder="What should I call you?"
            className={`mt-2 ${inputCls}`}
          />
        </div>

        {ch === 'email' && (
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor={IDS[ch].email} className="text-sm font-medium text-[#3f3f46] dark:text-zinc-200">
                Email address
              </label>
              <span className={CHIPS.required}>Required</span>
            </div>
            <input
              id={IDS[ch].email}
              type="email"
              autoComplete="email"
              value={fields[ch].email}
              onChange={set(ch, 'email')}
              aria-invalid={err.email ? true : undefined}
              placeholder="you@example.com"
              className={`mt-2 ${inputCls} ${
                err.email ? 'border-[#3f3f46] ring-2 ring-[#3f3f46]/20 dark:border-zinc-200 dark:ring-zinc-200/20' : ''
              }`}
            />
            {err.email && (
              <p
                role="alert"
                className="mt-2 font-[var(--font-mono)] text-[10px] font-medium tracking-[0.16em] text-[#3f3f46] uppercase dark:text-zinc-200"
              >
                <span aria-hidden>× </span>
                {err.email}
              </p>
            )}
          </div>
        )}

        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor={IDS[ch].message} className="text-sm font-medium text-[#3f3f46] dark:text-zinc-200">
              Message
            </label>
            <span className={CHIPS.required}>Required</span>
          </div>
          <textarea
            id={IDS[ch].message}
            rows={5}
            value={fields[ch].message}
            onChange={set(ch, 'message')}
            aria-invalid={err.message ? true : undefined}
            placeholder="A short introduction, an idea, or a project worth discussing…"
            className={`mt-2 resize-y ${inputCls} ${
              err.message ? 'border-[#3f3f46] ring-2 ring-[#3f3f46]/20 dark:border-zinc-200 dark:ring-zinc-200/20' : ''
            }`}
          />
          {err.message && (
            <p
              role="alert"
              className="mt-2 font-[var(--font-mono)] text-[10px] font-medium tracking-[0.16em] text-[#3f3f46] uppercase dark:text-zinc-200"
            >
              <span aria-hidden>× </span>
              {err.message}
            </p>
          )}
        </div>
      </div>
    );
  };

  const cta = (ch: Channel) => (
    <button
      type="submit"
      disabled={status === 'sending'}
      className="group/cta mt-auto inline-flex w-full cursor-pointer items-center justify-center gap-3 rounded-full bg-[#3f3f46] py-3 pr-2 pl-6 text-sm font-medium text-white transition-colors duration-200 hover:bg-black focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3f3f46] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70 dark:bg-zinc-200 dark:text-[#09090b] dark:hover:bg-white dark:focus-visible:ring-zinc-200"
    >
      {status === 'sending' ? 'Sending…' : ch === 'email' ? 'Send message' : 'Send on Telegram'}
      <span
        aria-hidden
        className="grid h-9 w-9 place-items-center rounded-full bg-white text-[#3f3f46] transition-transform duration-300 group-hover/cta:translate-x-0.5 dark:bg-[#09090b] dark:text-zinc-100"
      >
        {status === 'sending' ? (
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />
        ) : (
          <ArrowRight className="h-4 w-4" />
        )}
      </span>
    </button>
  );

  /* -------------------------------- card -------------------------------- */

  return (
    <article className="relative rounded-[28px] border border-[#71717a]/25 bg-white/72 p-6 shadow-sm backdrop-blur-xl sm:p-8 lg:p-10 dark:border-[#71717a]/30 dark:bg-[#18181b]/60">
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px rounded-t-[28px] bg-gradient-to-r from-transparent via-white/60 to-transparent dark:via-white/10" />
      {/* corner markers — same plus motif as the AeroShards field */}
      <span aria-hidden className="pointer-events-none absolute top-2.5 left-3 font-[var(--font-mono)] text-[10px] text-[#71717a]/50 dark:text-zinc-500/70">+</span>
      <span aria-hidden className="pointer-events-none absolute top-2.5 right-3 font-[var(--font-mono)] text-[10px] text-[#71717a]/50 dark:text-zinc-500/70">+</span>
      <span aria-hidden className="pointer-events-none absolute bottom-2.5 left-3 font-[var(--font-mono)] text-[10px] text-[#71717a]/50 dark:text-zinc-500/70">+</span>
      <span aria-hidden className="pointer-events-none absolute right-3 bottom-2.5 font-[var(--font-mono)] text-[10px] text-[#71717a]/50 dark:text-zinc-500/70">+</span>

      {/* mono header row */}
      <div className="flex items-center gap-3 font-[var(--font-mono)] text-[10.5px] font-medium tracking-[0.18em] text-[#71717a] uppercase dark:text-zinc-400">
        <span>01</span>
        <span aria-hidden className="h-px w-6 bg-[#71717a]/40" />
        <span aria-hidden>+</span>
        <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-[#71717a]/30 to-transparent" />
        <span>{channel === 'email' ? 'Email form' : 'Telegram form'}</span>
      </div>

      {status === 'sent' ? (
        <div className="relative z-10 flex flex-col items-start py-10">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-[#3f3f46] text-white dark:bg-zinc-200 dark:text-[#09090b]">
            <Check className="h-5 w-5" />
          </span>
          <h3 className="mt-6 font-[var(--font-display)] text-3xl font-bold tracking-[-0.03em] text-[#3f3f46] dark:text-zinc-100">
            Message sent.
          </h3>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#71717a] dark:text-zinc-400">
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
        <div className="relative z-10 mt-7">
          {/* swipe pager: drag / touch horizontally; two dots below */}
          <div
            ref={viewportRef}
            role="group"
            aria-label="Contact channel — swipe horizontally between Email and Telegram"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') {
                e.preventDefault();
                goTo(pageRef.current - 1);
              } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                goTo(pageRef.current + 1);
              }
            }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            className="touch-pan-y cursor-grab select-none overflow-hidden rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#71717a] active:cursor-grabbing"
          >
            <div ref={trackRef} className="flex items-stretch">
              {PAGES.map((ch) => (
                <div key={ch} className="flex w-full shrink-0 flex-col">
                  <form onSubmit={onSubmit(ch)} noValidate className="flex flex-1 flex-col">
                    {pageFields(ch)}
                    {cta(ch)}
                  </form>
                </div>
              ))}
            </div>
          </div>

          {/* two-dot page indicator */}
          <div aria-hidden className="mt-6 flex items-center justify-center gap-2">
            {PAGES.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 w-1.5 rounded-full transition-colors duration-300 motion-reduce:transition-none ${
                  page === i ? 'bg-[#3f3f46] dark:bg-zinc-200' : 'bg-[#71717a]/35 dark:bg-zinc-500/50'
                }`}
              />
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

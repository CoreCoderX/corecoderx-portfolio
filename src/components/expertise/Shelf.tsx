import { useEffect, useState } from 'react';
import type { ExpertiseCategory, ExpertiseIcon } from '../../data/expertise';
import ASCIIText from './ASCIIText';

/**
 * Shelf — the crescent-moon wall unit from the reference, redrawn in the
 * graphite palette. A TV in the middle plays an ASCII loop, the category's
 * icons are scattered across the boards (reshuffled on every scroll step),
 * and everything sits still while `assembled` is false so the section can
 * assemble in place.
 */

/** Design space — every coordinate below is in this 560×560 box. */
const BOX = 560;

interface Slot {
  x: number;
  y: number; // top of the shelf board the icon stands on
}

/** Positions standing on a board (icon bottom edge rests at y). */
/* Slots sit clear of every decor piece (frame, clock, book stack, boxes,
   vase, plant, standing books, verticals, TV) — 40px icons, min 4px gaps. */
const SLOTS: Slot[] = [
  { x: 150, y: 104 },
  { x: 230, y: 104 },
  { x: 300, y: 104 },
  { x: 136, y: 206 },
  { x: 330, y: 206 },
  { x: 430, y: 206 },
  { x: 156, y: 446 },
  { x: 210, y: 446 },
  { x: 258, y: 446 },
];

/** What the TV plays per category. */
const TV_TEXT: Record<string, string> = {
  agentic: '>_',
  application: '< >',
  languages: '{ }',
  backend: '=>',
  tooling: '$_',
  frontend: '</>',
};

const ICON = 40; // px in design space

interface Palette {
  board: string;
  boardStroke: string;
  boardShadow: string;
  decor: string;
  decorStroke: string;
  decorFace: string;
  ink: string;
}

const LIGHT: Palette = {
  board: '#e4e4e7',
  boardStroke: 'rgba(113,113,122,0.6)',
  boardShadow: 'rgba(113,113,122,0.28)',
  decor: '#d4d4d8',
  decorStroke: 'rgba(113,113,122,0.75)',
  decorFace: '#f4f4f5',
  ink: '#3f3f46',
};

const DARK: Palette = {
  board: '#18181b',
  boardStroke: 'rgba(113,113,122,0.7)',
  boardShadow: 'rgba(0,0,0,0.5)',
  decor: '#27272a',
  decorStroke: 'rgba(161,161,170,0.5)',
  decorFace: '#09090b',
  ink: '#f4f4f5',
};

interface ShelfProps {
  category: ExpertiseCategory;
  assembled: boolean;
  isDark: boolean;
  reducedMotion?: boolean;
}

function shuffle<T>(items: T[]): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export default function Shelf({ category, assembled, isDark, reducedMotion = false }: ShelfProps) {
  const p = isDark ? DARK : LIGHT;
  const [placement, setPlacement] = useState<Array<{ icon: ExpertiseIcon; slot: number }>>([]);

  /* reshuffle the boards on every scroll step */
  useEffect(() => {
    const slots = shuffle(SLOTS.map((_, i) => i));
    setPlacement(category.icons.map((icon, i) => ({ icon, slot: slots[i] })));
  }, [category]);

  const t = (ms: number) => (reducedMotion ? '0ms' : `${ms}ms`);

  return (
    <div
      className="relative mx-auto aspect-square w-[min(100%,40svh)] lg:w-[min(100%,440px)]"
      aria-hidden={!assembled}
    >
      {/* ---------- wall the unit is mounted on ---------- */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-2 z-0 overflow-hidden rounded-[22px] border sm:-inset-4"
        style={{
          borderColor: isDark ? 'rgba(113,113,122,0.42)' : 'rgba(113,113,122,0.34)',
          backgroundColor: isDark ? '#101013' : '#e9e9ec',
          backgroundImage: isDark
            ? [
                'radial-gradient(120% 85% at 50% -5%, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0) 44%)',
                'repeating-linear-gradient(0deg, rgba(0,0,0,0.5) 0 1px, transparent 1px 52px)',
                'repeating-linear-gradient(91deg, rgba(255,255,255,0.022) 0 1px, transparent 1px 7px)',
                'linear-gradient(180deg, #1a1a1e 0%, #0b0b0e 100%)',
              ].join(',')
            : [
                'radial-gradient(120% 85% at 50% -5%, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.28) 40%, rgba(113,113,122,0.14) 100%)',
                'repeating-linear-gradient(0deg, rgba(63,63,70,0.075) 0 1px, transparent 1px 52px)',
                'repeating-linear-gradient(91deg, rgba(255,255,255,0.4) 0 1px, transparent 1px 7px)',
                'linear-gradient(180deg, #f4f4f6 0%, #dfdfe3 100%)',
              ].join(','),
          boxShadow: isDark
            ? 'inset 0 2px 6px rgba(255,255,255,0.05), inset 0 -26px 52px rgba(0,0,0,0.62), inset 0 0 70px rgba(0,0,0,0.42), 0 34px 70px -42px rgba(0,0,0,0.9)'
            : 'inset 0 2px 6px rgba(255,255,255,0.9), inset 0 -26px 52px rgba(63,63,70,0.1), inset 0 0 70px rgba(113,113,122,0.12), 0 34px 70px -42px rgba(63,63,70,0.55)',
        }}
      />

      {/* ---------- boards and decor ---------- */}
      <svg
        viewBox={`0 0 ${BOX} ${BOX}`}
        className={`absolute inset-0 z-[1] h-full w-full transition-[opacity,transform] duration-700 ease-out ${
          assembled ? 'scale-100 opacity-100' : reducedMotion ? 'scale-100 opacity-0' : 'scale-[0.95] opacity-0'
        }`}
        style={{ transitionDelay: t(60) }}
      >
        <defs>
          <filter id="shelf-board-shadow" x="-20%" y="-60%" width="140%" height="240%">
            <feDropShadow
              dx="0"
              dy="6"
              stdDeviation="5"
              floodColor={isDark ? '#000000' : '#71717a'}
              floodOpacity={isDark ? 0.5 : 0.26}
            />
          </filter>
        </defs>

        {/* boards (staggered assemble) */}
        {[
          { x: 104, y: 104, w: 333 },
          { x: 56, y: 206, w: 454 },
          { x: 70, y: 344, w: 444 },
          { x: 150, y: 446, w: 270 },
          { x: 446, y: 250, w: 76 },
        ].map((b, i) => (
          <g
            key={`${b.x}-${b.y}`}
            filter="url(#shelf-board-shadow)"
            style={{
              transition: `opacity 480ms ease ${t(140 + i * 90)}, transform 480ms ease ${t(140 + i * 90)}`,
              opacity: assembled ? 1 : 0,
              transform: assembled ? 'none' : 'translateX(14px)',
            }}
          >
            <rect x={b.x} y={b.y + 3} width={b.w} height={13} rx="3" fill={p.boardShadow} />
            <rect
              x={b.x}
              y={b.y}
              width={b.w}
              height={13}
              rx="3"
              fill={p.board}
              stroke={p.boardStroke}
              strokeWidth="1.6"
              style={{ transition: 'fill 300ms ease, stroke 300ms ease' }}
            />
            <rect
              x={b.x + 2}
              y={b.y + 1.2}
              width={Math.max(0, b.w - 4)}
              height="1.8"
              rx="0.9"
              fill={isDark ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.72)'}
              style={{ transition: 'fill 300ms ease' }}
            />
          </g>
        ))}

        {/* vertical dividers */}
        {[
          { x: 116, y: 117, h: 89 },
          { x: 56, y: 219, h: 125 },
          { x: 446, y: 219, h: 125 },
          { x: 394, y: 357, h: 89 },
        ].map((v, i) => (
          <rect
            key={`v${i}`}
            x={v.x}
            y={v.y}
            width={12}
            height={v.h}
            rx="3"
            fill={p.board}
            stroke={p.boardStroke}
            strokeWidth="1.6"
            style={{
              transition: `fill 300ms ease, stroke 300ms ease, opacity 480ms ease ${t(200 + i * 80)}`,
              opacity: assembled ? 1 : 0,
            }}
          />
        ))}

        {/* ---------- static decor ---------- */}
        <g
          style={{
            transition: `opacity 520ms ease ${t(420)}`,
            opacity: assembled ? 1 : 0,
          }}
        >
          {/* picture frame, left column */}
          <rect x="64" y="128" width="52" height="78" rx="4" fill={p.decor} stroke={p.decorStroke} strokeWidth="2" />
          <rect x="74" y="140" width="32" height="42" rx="2" fill={p.decorFace} stroke={p.decorStroke} strokeWidth="1.4" />
          <path d="M80 174 L90 160 L97 168 L102 162 L104 176 Z" fill={p.decorStroke} opacity="0.7" />

          {/* clock on the second board */}
          <circle cx="276" cy="180" r="26" fill={p.decor} stroke={p.decorStroke} strokeWidth="2.4" />
          <circle cx="276" cy="180" r="19" fill={p.decorFace} stroke={p.decorStroke} strokeWidth="1.2" />
          <line x1="276" y1="180" x2="276" y2="167" stroke={p.ink} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="276" y1="180" x2="285" y2="185" stroke={p.ink} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="276" cy="180" r="2.4" fill={p.ink} />

          {/* book stack on the top board */}
          <rect x="352" y="95" width="74" height="9" rx="2" fill={p.decor} stroke={p.decorStroke} strokeWidth="1.4" />
          <rect x="356" y="86" width="66" height="9" rx="2" fill={p.decorFace} stroke={p.decorStroke} strokeWidth="1.4" />
          <rect x="350" y="77" width="70" height="9" rx="2" fill={p.decor} stroke={p.decorStroke} strokeWidth="1.4" />

          {/* storage boxes, third board left */}
          <rect x="76" y="316" width="56" height="28" rx="3" fill={p.decor} stroke={p.decorStroke} strokeWidth="1.6" />
          <rect x="84" y="294" width="42" height="22" rx="3" fill={p.decorFace} stroke={p.decorStroke} strokeWidth="1.6" />
          <line x1="105" y1="316" x2="105" y2="344" stroke={p.decorStroke} strokeWidth="1.4" />

          {/* vase, third board right */}
          <path d="M476 344 C470 332 470 322 476 314 L500 314 C506 322 506 332 500 344 Z" fill={p.decor} stroke={p.decorStroke} strokeWidth="1.6" />
          <rect x="481" y="302" width="14" height="14" rx="2" fill={p.decor} stroke={p.decorStroke} strokeWidth="1.6" />

          {/* plant on the small right shelf */}
          <path d="M474 250 L481 226 L503 226 L510 250 Z" fill={p.decor} stroke={p.decorStroke} strokeWidth="1.8" />
          <path d="M492 226 C488 210 480 204 474 202 C480 210 484 218 486 226 Z" fill={p.decorStroke} opacity="0.85" />
          <path d="M493 226 C497 212 505 206 512 204 C506 212 502 219 499 226 Z" fill={p.decorStroke} opacity="0.7" />
          <path d="M492 226 C492 214 490 206 488 200 C493 206 496 216 496 226 Z" fill={p.decorStroke} opacity="0.95" />

          {/* standing books, bottom board */}
          <rect x="300" y="394" width="10" height="52" rx="1.5" fill={p.decor} stroke={p.decorStroke} strokeWidth="1.4" />
          <rect x="312" y="398" width="8" height="48" rx="1.5" fill={p.decorFace} stroke={p.decorStroke} strokeWidth="1.4" />
          <rect x="322" y="392" width="11" height="54" rx="1.5" fill={p.decor} stroke={p.decorStroke} strokeWidth="1.4" />
          <rect x="335" y="400" width="7" height="46" rx="1.5" fill={p.decorFace} stroke={p.decorStroke} strokeWidth="1.4" />
          <rect x="344" y="396" width="10" height="50" rx="1.5" fill={p.decor} stroke={p.decorStroke} strokeWidth="1.4" />
        </g>
      </svg>

      {/* ---------- the TV ---------- */}
      <div
        className="absolute z-[2] transition-[opacity,transform] duration-500 ease-out"
        style={{
          left: `${(138 / BOX) * 100}%`,
          top: `${(232 / BOX) * 100}%`,
          width: `${(286 / BOX) * 100}%`,
          height: `${(104 / BOX) * 100}%`,
          transitionDelay: t(520),
          opacity: assembled ? 1 : 0,
          transform: assembled ? 'none' : 'scale(0.9)',
        }}
      >
        <div className="relative h-full w-full overflow-hidden rounded-[6px] border border-[#71717a]/50 bg-[#18181b] p-[3%] shadow-[0_10px_24px_-12px_rgba(0,0,0,0.5)] dark:border-[#71717a]/60">
          <div className="relative h-full w-full overflow-hidden rounded-[3px] bg-[#09090b]">
            {assembled && (
              <ASCIIText
                key={category.id}
                text={TV_TEXT[category.id] ?? '</>'}
                asciiFontSize={8}
                charset=" ▁▂▃█"
                colors={['#ffffff', '#d4d4d8', '#a1a1aa']}
                textColor="#f4f4f5"
                textScale={1.7}
                blocks={0.2}
                chroma={0.6}
                hueShift={0}
                theme="dark"
              />
            )}
          </div>
        </div>
      </div>

      {/* ---------- icons scattered on the boards ---------- */}
      {assembled &&
        placement.map(({ icon, slot }, i) => {
          const s = SLOTS[slot];
          return (
            <span
              key={`${category.id}-${icon.id}`}
              className="absolute z-[3] block"
              style={{
                left: `${(s.x / BOX) * 100}%`,
                top: `${((s.y - ICON) / BOX) * 100}%`,
                width: `${(ICON / BOX) * 100}%`,
                height: `${(ICON / BOX) * 100}%`,
                animation: reducedMotion ? undefined : `icon-pop 380ms ease-out ${i * 45}ms both`,
              }}
            >
              <img
                src={icon.file}
                alt={icon.label}
                title={icon.label}
                draggable={false}
                className="shelf-icon h-full w-full select-none"
              />
            </span>
          );
        })}
    </div>
  );
}

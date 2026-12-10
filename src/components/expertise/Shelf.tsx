import { useEffect, useState } from 'react';
import type { ExpertiseCategory, ExpertiseIcon } from '../../data/expertise';
import ASCIIText from './ASCIIText';

/**
 * Shelf — the crescent-moon wall unit from the reference, redrawn in the
 * graphite palette. A TV in the middle plays an ASCII loop, the category's
 * icons stand on little display plinths across the boards (reshuffled on
 * every scroll step), and everything sits still while `assembled` is false
 * so the section can assemble in place.
 */

/** Design space — every coordinate below is in this 560×560 box. */
const BOX = 560;

interface Slot {
  x: number;
  y: number; // top of the shelf board the icon stands on
}

/** Positions standing on a board (icon bottom edge rests at y). */
/* Slots sit clear of every decor piece (frame, clock, book stack, boxes,
   vase, plant, standing books, verticals, TV) — 42px icons, min 4px gaps. */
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

const ICON = 42; // px in design space

/** Brand marks that are near-black and need a light silhouette in dark mode. */
const DARK_LOGOS = new Set(['opencode', 'cline', 'expo', 'github', 'nextdotjs', 'threedotjs']);

interface Palette {
  board: string;
  boardTop: string;
  boardBottom: string;
  boardStroke: string;
  boardShadow: string;
  grain: string;
  decor: string;
  decorTop: string;
  decorStroke: string;
  decorFace: string;
  ink: string;
  sheen: string;
}

const LIGHT: Palette = {
  board: '#e4e4e7',
  boardTop: '#f7f7f8',
  boardBottom: '#cfcfd4',
  boardStroke: 'rgba(113,113,122,0.6)',
  boardShadow: 'rgba(113,113,122,0.3)',
  grain: 'rgba(113,113,122,0.28)',
  decor: '#d4d4d8',
  decorTop: '#ededf0',
  decorStroke: 'rgba(113,113,122,0.75)',
  decorFace: '#f4f4f5',
  ink: '#3f3f46',
  sheen: 'rgba(255,255,255,0.9)',
};

const DARK: Palette = {
  board: '#18181b',
  boardTop: '#29292e',
  boardBottom: '#101012',
  boardStroke: 'rgba(113,113,122,0.7)',
  boardShadow: 'rgba(0,0,0,0.55)',
  grain: 'rgba(161,161,170,0.18)',
  decor: '#27272a',
  decorTop: '#3a3a40',
  decorStroke: 'rgba(161,161,170,0.5)',
  decorFace: '#09090b',
  ink: '#f4f4f5',
  sheen: 'rgba(255,255,255,0.16)',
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

  const boards = [
    { x: 104, y: 104, w: 333 },
    { x: 56, y: 206, w: 454 },
    { x: 70, y: 344, w: 444 },
    { x: 150, y: 446, w: 270 },
    { x: 446, y: 250, w: 76 },
  ];

  return (
    <div
      className="relative mx-auto aspect-square w-[min(100%,40svh)] lg:w-[min(100%,430px)]"
      aria-hidden={!assembled}
    >
      {/* ---------- boards and decor ---------- */}
      <svg
        viewBox={`0 0 ${BOX} ${BOX}`}
        className={`absolute inset-0 h-full w-full transition-[opacity,transform] duration-700 ease-out ${
          assembled ? 'scale-100 opacity-100' : reducedMotion ? 'scale-100 opacity-0' : 'scale-[0.95] opacity-0'
        }`}
        style={{ transitionDelay: t(60) }}
      >
        <defs>
          <linearGradient id="shelfBoard" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.boardTop} />
            <stop offset="55%" stopColor={p.board} />
            <stop offset="100%" stopColor={p.boardBottom} />
          </linearGradient>
          <linearGradient id="shelfDecor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.decorTop} />
            <stop offset="100%" stopColor={p.decor} />
          </linearGradient>
          <linearGradient id="shelfMetal" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={p.boardBottom} />
            <stop offset="45%" stopColor={p.boardTop} />
            <stop offset="100%" stopColor={p.boardBottom} />
          </linearGradient>
          <pattern id="shelfGrain" width="7" height="7" patternUnits="userSpaceOnUse">
            <path d="M0 3.5 H7" stroke={p.grain} strokeWidth="0.45" />
            <path d="M3.5 0 V7" stroke={p.grain} strokeWidth="0.3" opacity="0.5" />
          </pattern>
        </defs>

        {/* boards (staggered assemble) */}
        {boards.map((b, i) => (
          <g
            key={`${b.x}-${b.y}`}
            style={{
              transition: `opacity 480ms ease ${t(140 + i * 90)}, transform 480ms ease ${t(140 + i * 90)}`,
              opacity: assembled ? 1 : 0,
              transform: assembled ? 'none' : 'translateX(14px)',
            }}
          >
            <rect x={b.x} y={b.y + 4} width={b.w} height={13} rx="3" fill={p.boardShadow} />
            <rect
              x={b.x}
              y={b.y}
              width={b.w}
              height={13}
              rx="3"
              fill="url(#shelfBoard)"
              stroke={p.boardStroke}
              strokeWidth="1.4"
              style={{ transition: 'fill 300ms ease, stroke 300ms ease' }}
            />
            <rect x={b.x + 2} y={b.y} width={b.w - 4} height={13} rx="3" fill="url(#shelfGrain)" opacity="0.5" />
            {/* top bevel highlight + underside shadow */}
            <rect x={b.x + 3} y={b.y + 1} width={b.w - 6} height="1.2" rx="0.6" fill={p.sheen} opacity="0.85" />
            <rect x={b.x + 3} y={b.y + 11.4} width={b.w - 6} height="1" rx="0.5" fill={p.boardShadow} opacity="0.5" />
            {/* end caps */}
            <circle cx={b.x + 6} cy={b.y + 6.5} r="1.5" fill={p.boardStroke} opacity="0.55" />
            <circle cx={b.x + b.w - 6} cy={b.y + 6.5} r="1.5" fill={p.boardStroke} opacity="0.55" />
          </g>
        ))}

        {/* vertical dividers */}
        {[
          { x: 116, y: 117, h: 89 },
          { x: 56, y: 219, h: 125 },
          { x: 446, y: 219, h: 125 },
          { x: 394, y: 357, h: 89 },
        ].map((v, i) => (
          <g
            key={`v${i}`}
            style={{
              transition: `fill 300ms ease, stroke 300ms ease, opacity 480ms ease ${t(200 + i * 80)}`,
              opacity: assembled ? 1 : 0,
            }}
          >
            <rect x={v.x + 2} y={v.y} width="12" height={v.h} rx="3" fill={p.boardShadow} opacity="0.6" />
            <rect
              x={v.x}
              y={v.y}
              width="12"
              height={v.h}
              rx="3"
              fill="url(#shelfMetal)"
              stroke={p.boardStroke}
              strokeWidth="1.4"
            />
            <rect x={v.x + 2} y={v.y + 2} width="2" height={v.h - 4} rx="1" fill={p.sheen} opacity="0.5" />
          </g>
        ))}

        {/* ---------- static decor ---------- */}
        <g
          style={{
            transition: `opacity 520ms ease ${t(420)}`,
            opacity: assembled ? 1 : 0,
          }}
        >
          {/* picture frame, left column */}
          <rect x="64" y="128" width="52" height="78" rx="4" fill="url(#shelfDecor)" stroke={p.decorStroke} strokeWidth="2" />
          <rect x="70" y="134" width="40" height="66" rx="2" fill="none" stroke={p.decorStroke} strokeWidth="1" opacity="0.6" />
          <rect x="74" y="140" width="32" height="42" rx="2" fill={p.decorFace} stroke={p.decorStroke} strokeWidth="1.4" />
          <path d="M80 174 L90 160 L97 168 L102 162 L104 176 Z" fill={p.decorStroke} opacity="0.7" />
          <circle cx="98" cy="149" r="3" fill={p.decorStroke} opacity="0.55" />

          {/* clock on the second board */}
          <circle cx="276" cy="180" r="26" fill="url(#shelfDecor)" stroke={p.decorStroke} strokeWidth="2.4" />
          <circle cx="276" cy="180" r="19" fill={p.decorFace} stroke={p.decorStroke} strokeWidth="1.2" />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i / 12) * Math.PI * 2;
            const r1 = 15;
            const r2 = i % 3 === 0 ? 17.5 : 16.6;
            return (
              <line
                key={i}
                x1={276 + Math.cos(a) * r1}
                y1={180 + Math.sin(a) * r1}
                x2={276 + Math.cos(a) * r2}
                y2={180 + Math.sin(a) * r2}
                stroke={p.ink}
                strokeWidth={i % 3 === 0 ? 1.4 : 0.7}
                opacity={i % 3 === 0 ? 0.8 : 0.5}
                strokeLinecap="round"
              />
            );
          })}
          <line x1="276" y1="180" x2="276" y2="167" stroke={p.ink} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="276" y1="180" x2="285" y2="185" stroke={p.ink} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="276" cy="180" r="2.4" fill={p.ink} />

          {/* book stack on the top board */}
          <rect x="352" y="95" width="74" height="9" rx="2" fill="url(#shelfDecor)" stroke={p.decorStroke} strokeWidth="1.4" />
          <rect x="356" y="86" width="66" height="9" rx="2" fill={p.decorFace} stroke={p.decorStroke} strokeWidth="1.4" />
          <rect x="350" y="77" width="70" height="9" rx="2" fill="url(#shelfDecor)" stroke={p.decorStroke} strokeWidth="1.4" />
          <line x1="358" y1="81.5" x2="412" y2="81.5" stroke={p.decorStroke} strokeWidth="0.7" opacity="0.6" />
          <line x1="362" y1="90.5" x2="418" y2="90.5" stroke={p.decorStroke} strokeWidth="0.7" opacity="0.6" />

          {/* storage boxes, third board left */}
          <rect x="76" y="316" width="56" height="28" rx="3" fill="url(#shelfDecor)" stroke={p.decorStroke} strokeWidth="1.6" />
          <rect x="84" y="294" width="42" height="22" rx="3" fill={p.decorFace} stroke={p.decorStroke} strokeWidth="1.6" />
          <line x1="105" y1="316" x2="105" y2="344" stroke={p.decorStroke} strokeWidth="1.4" />
          <rect x="88" y="299" width="34" height="3" rx="1.5" fill={p.decorStroke} opacity="0.35" />

          {/* vase, third board right */}
          <path d="M476 344 C470 332 470 322 476 314 L500 314 C506 322 506 332 500 344 Z" fill="url(#shelfDecor)" stroke={p.decorStroke} strokeWidth="1.6" />
          <rect x="481" y="302" width="14" height="14" rx="2" fill="url(#shelfDecor)" stroke={p.decorStroke} strokeWidth="1.6" />
          <path d="M479 330 C486 326 494 326 501 330" stroke={p.decorStroke} strokeWidth="0.8" fill="none" opacity="0.6" />

          {/* plant on the small right shelf */}
          <path d="M474 250 L481 226 L503 226 L510 250 Z" fill="url(#shelfDecor)" stroke={p.decorStroke} strokeWidth="1.8" />
          <path d="M492 226 C488 210 480 204 474 202 C480 210 484 218 486 226 Z" fill={p.decorStroke} opacity="0.85" />
          <path d="M493 226 C497 212 505 206 512 204 C506 212 502 219 499 226 Z" fill={p.decorStroke} opacity="0.7" />
          <path d="M492 226 C492 214 490 206 488 200 C493 206 496 216 496 226 Z" fill={p.decorStroke} opacity="0.95" />

          {/* standing books, bottom board */}
          <rect x="300" y="394" width="10" height="52" rx="1.5" fill="url(#shelfDecor)" stroke={p.decorStroke} strokeWidth="1.4" />
          <rect x="312" y="398" width="8" height="48" rx="1.5" fill={p.decorFace} stroke={p.decorStroke} strokeWidth="1.4" />
          <rect x="322" y="392" width="11" height="54" rx="1.5" fill="url(#shelfDecor)" stroke={p.decorStroke} strokeWidth="1.4" />
          <rect x="335" y="400" width="7" height="46" rx="1.5" fill={p.decorFace} stroke={p.decorStroke} strokeWidth="1.4" />
          <rect x="344" y="396" width="10" height="50" rx="1.5" fill="url(#shelfDecor)" stroke={p.decorStroke} strokeWidth="1.4" />
          {[305, 326, 349].map((x) => (
            <line key={x} x1={x} y1="398" x2={x} y2="442" stroke={p.decorStroke} strokeWidth="0.6" opacity="0.5" />
          ))}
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

      {/* ---------- icons displayed on the boards ---------- */}
      {assembled &&
        placement.map(({ icon, slot }, i) => {
          const s = SLOTS[slot];
          const monoDark = isDark && DARK_LOGOS.has(icon.id);
          return (
            <span
              key={`${category.id}-${icon.id}`}
              className="shelf-item absolute z-[3] block"
              style={{
                left: `${(s.x / BOX) * 100}%`,
                top: `${((s.y - ICON) / BOX) * 100}%`,
                width: `${(ICON / BOX) * 100}%`,
                height: `${(ICON / BOX) * 100}%`,
                animation: reducedMotion ? undefined : `icon-pop 380ms ease-out ${i * 45}ms both`,
              }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-[8%] bottom-0 h-[8%] translate-y-1/2 rounded-[50%] bg-[#3f3f46]/30 blur-[2px] dark:bg-black/70"
              />
              <span aria-hidden="true" className="shelf-plinth pointer-events-none absolute bottom-0 left-1/2 h-[14%] w-[104%] -translate-x-1/2 translate-y-[38%] rounded-[1.5px]" />
              <img
                src={icon.file}
                alt={icon.label}
                title={icon.label}
                draggable={false}
                className={`shelf-icon relative z-[1] h-full w-full select-none ${monoDark ? 'shelf-icon--light' : ''}`}
              />
            </span>
          );
        })}
    </div>
  );
}

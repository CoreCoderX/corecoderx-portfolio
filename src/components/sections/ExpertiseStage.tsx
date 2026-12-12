import type { KeyboardEvent } from 'react';
import { EXPERTISE } from '../../data/expertise';
import { GRAPHITE_COLORS } from '../../data/profile';
import useIsDesktop from '../../hooks/useIsDesktop';
import ExpertiseWheel from '../expertise/ExpertiseWheel';
import TechText from '../reactbits/TechText';

interface ExpertiseStageProps {
  visible: boolean;
  /** -1 until the category sequence begins; then 0..5 */
  active: number;
  isDark: boolean;
  reducedMotion: boolean;
  /** 0..1 — the title rising and settling into the middle of the stage. */
  entrance: number;
  /** 0..1 — the title leaving and the wheel assembling at the bottom. */
  content: number;
  /** Jump the page scroll to a discipline. */
  onSelect: (index: number) => void;
}

/**
 * Icons whose brand logo is genuinely black/white: they must flip to white
 * in dark mode or they vanish. Everything else keeps its own colour.
 */
const INK_LOGOS = new Set([
  'opencode', 'cline', 'expo', 'github', 'nextdotjs', 'threedotjs', 'cursor',
  'express', 'vercel', 'render', 'prisma', 'rust', 'tokio', 'onnx', 'oauth',
  'framer', 'ghidra', 'ida',
]);

/**
 * Monochrome brand glyphs that should carry the brand's own colour (the
 * simple-icons source is a single black path). Tinted through a CSS mask so
 * the original silhouette is preserved. Vite, Tailwind, MongoDB, Cloudflare,
 * C++, Kilo Code … all read as their real logo instead of a black blob.
 */
const BRAND_TINT: Record<string, string> = {
  kilocode: '#FFD700',
  android: '#3DDC84',
  electron: '#47848F',
  cloudflare: '#F38020',
  nginx: '#009639',
  githubactions: '#2088FF',
  vite: '#646CFF',
  tailwindcss: '#06B6D4',
  netlify: '#00C7B7',
  opencv: '#5C3EE8',
  mediapipe: '#0097A7',
  pytorch: '#EE4C2C',
  tensorflow: '#FF6F00',
  yolo: '#00AEEF',
  scikitlearn: '#F7931E',
  huggingface: '#FFD21E',
  mongodb: '#47A248',
  redis: '#DC382D',
  firebase: '#FFCA28',
  sqlite: '#0F80CC',
  elasticsearch: '#00BFB3',
  gemini: '#4285F4',
  cplusplus: '#00599C',
};
const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const smoothstep = (value: number) => value * value * (3 - 2 * value);

export default function ExpertiseStage({
  visible,
  active,
  isDark,
  reducedMotion,
  entrance,
  content,
  onSelect,
}: ExpertiseStageProps) {
  const wide = useIsDesktop(1024);
  const activeIndex = Math.min(EXPERTISE.length - 1, Math.max(0, active));
  const category = EXPERTISE[activeIndex];

  const titleExit = smoothstep(clamp01((content - 0.18) / 0.62));
  const titleOpacity = clamp01(entrance) * (1 - titleExit);
  const titleOffset = (1 - clamp01(entrance)) * 4 - titleExit * 38;

  const reveal = smoothstep(clamp01((content - 0.52) / 0.48));
  const wheelOpacity = clamp01((content - 0.46) / 0.54);
  const wheelShift = (1 - wheelOpacity) * 64;
  const wheelScale = 0.96 + wheelOpacity * 0.04;

  const move = (index: number) => {
    onSelect((index + EXPERTISE.length) % EXPERTISE.length);
  };

  const onWheelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        event.preventDefault();
        move(activeIndex + 1);
        break;
      case 'ArrowUp':
      case 'ArrowLeft':
        event.preventDefault();
        move(activeIndex - 1);
        break;
      case 'Home':
        event.preventDefault();
        move(0);
        break;
      case 'End':
        event.preventDefault();
        move(EXPERTISE.length - 1);
        break;
      default:
        break;
    }
  };

  return (
    <div
      id="expertise-stage"
      aria-hidden={!visible}
      // No clipping, on purpose. On a phone the wheel sits low and its lower
      // half must paint over the card strip that follows the stage; clipping
      // it here cut the wheel in half, so it read as missing. The page never
      // scrolls sideways, so an unpainted gutter is not a risk.
      className={`absolute inset-0 z-[7] transition-opacity duration-500 ${
        visible ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      {visible ? (
        <div className="expertise-dial relative h-full w-full overflow-hidden">
          <div
            className="absolute left-1/2 top-[45%] z-20 w-[min(92vw,980px)] text-center"
            style={{
              opacity: titleOpacity,
              transform: `translate(-50%, -50%) translateY(${titleOffset}vh)`,
              transition: reducedMotion ? 'none' : 'transform 120ms linear, opacity 160ms linear',
              pointerEvents: titleOpacity > 0.2 ? 'auto' : 'none',
            }}
          >
            <h2 className="sr-only">Expertise</h2>
            <TechText
              text="Expertise"
              fontFamily="Space Grotesk, Inter, system-ui, sans-serif"
              fontWeight={700}
              fontSize={wide ? 112 : 64}
              letterSpacing={-0.04}
              align="center"
              color={isDark ? '#f4f4f5' : GRAPHITE_COLORS.primary}
              accentColor={GRAPHITE_COLORS.secondary}
              reveal="letter"
              reach={180}
              softness={0.7}
              lineStyle="dashed"
              dashLength={4}
              dashGap={2}
              strokeWidth={1.5}
              specks={12}
              selection
              draggable
              bounce={0.4}
              clickKick
              sweep
              speed={0.95}
              intro="metrics"
              introDuration={1.5}
              inset={2}
              className="h-[120px] sm:h-[150px] lg:h-[176px]"
            />
          </div>

          <div
            className="absolute inset-x-0 top-[9%] bottom-[24%] z-10 flex items-center justify-center px-5 text-center sm:px-8 lg:bottom-[38%]"
            style={{
              opacity: reveal,
              transform: `translateY(${(1 - reveal) * 18}px)`,
              transition: reducedMotion ? 'none' : 'opacity 300ms linear, transform 420ms cubic-bezier(0.16, 1, 0.3, 1)',
              pointerEvents: reveal > 0.8 ? 'auto' : 'none',
            }}
          >
            <div key={category.id} className="dial-copy w-full max-w-[800px]">
              <h3
                id="expertise-title"
                className="font-[var(--font-display)] text-[30px] leading-[1.05] font-bold tracking-[-0.04em] text-[#3f3f46] sm:text-4xl lg:text-[40px] dark:text-zinc-100"
              >
                {category.title}
              </h3>
              <p className="mx-auto mt-3 max-w-[750px] text-[13px] leading-relaxed text-[#71717a] sm:mt-4 sm:text-[15px] dark:text-zinc-400">
                {category.body}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2 sm:mt-6">
                {category.icons.map((icon, index) => {
                  const tint = BRAND_TINT[icon.id];
                  return (
                    <span
                      key={icon.id}
                      title={icon.label}
                      className="dial-tool inline-flex min-h-8 items-center gap-2 rounded-full border border-[#71717a]/25 bg-white/70 px-3 py-1.5 text-[11px] font-medium text-[#71717a] transition-[transform,border-color,background-color,color] duration-200 hover:-translate-y-0.5 hover:border-[#71717a]/50 hover:bg-white hover:text-[#3f3f46] dark:border-[#71717a]/30 dark:bg-zinc-100/5 dark:text-zinc-400 dark:hover:border-zinc-400/60 dark:hover:bg-zinc-100/10 dark:hover:text-zinc-100"
                      style={{ animationDelay: `${120 + index * 45}ms` }}
                    >
                      {tint ? (
                        <span
                          aria-hidden="true"
                          className="dial-tool__mask"
                          style={{
                            backgroundColor: tint,
                            WebkitMaskImage: `url(${icon.file})`,
                            maskImage: `url(${icon.file})`,
                          }}
                        />
                      ) : (
                        <img
                          src={icon.file}
                          alt=""
                          aria-hidden="true"
                          className={`h-3.5 w-3.5 flex-none object-contain ${
                            isDark && INK_LOGOS.has(icon.id) ? 'dial-tool__logo--light' : ''
                          }`}
                          onError={(event) => { event.currentTarget.style.display = 'none'; }}
                        />
                      )}
                      <span>{icon.label}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          <div
            role="slider"
            tabIndex={0}
            aria-label="Expertise disciplines"
            aria-valuemin={1}
            aria-valuemax={EXPERTISE.length}
            aria-valuenow={activeIndex + 1}
            aria-valuetext={category.title}
            aria-describedby="expertise-title"
            onKeyDown={onWheelKeyDown}
            className="wheel-slider absolute bottom-[-45px] sm:bottom-[-100px] lg:bottom-[-190px] left-1/2 z-[5] w-[138vw] sm:w-[110vw] max-w-[1340px]"
            style={{
              opacity: wheelOpacity,
              transform: `translateX(-50%) translateY(${wheelShift}px) scale(${wheelScale}) scaleY(0.72)`,
              transformOrigin: 'center bottom',
              transition: reducedMotion ? 'none' : 'opacity 420ms linear, transform 720ms cubic-bezier(0.16, 1, 0.3, 1)',
              pointerEvents: wheelOpacity > 0.75 ? 'auto' : 'none',
            }}
          >
            <ExpertiseWheel
              activeIndex={activeIndex}
              reducedMotion={reducedMotion}
              onSelect={onSelect}
            />
          </div>

          <p className="sr-only" aria-live="polite">
            Showing {category.title}
          </p>
        </div>
      ) : null}

      <style>{`
        .expertise-dial {
          --wheel-inactive: #e4e4e7;
          --wheel-hover: #d4d4d8;
          --wheel-active: #3f3f46;
          --wheel-active-ink: #ffffff;
          --wheel-ink: #71717a;
          --wheel-rim: rgba(113, 113, 122, 0.42);
          --wheel-ground: #ffffff;
        }

        .dark .expertise-dial {
          --wheel-inactive: #27272a;
          --wheel-hover: #3f3f46;
          --wheel-active: #f4f4f5;
          --wheel-active-ink: #09090b;
          --wheel-ink: #a1a1aa;
          --wheel-rim: rgba(161, 161, 170, 0.42);
          --wheel-ground: #09090b;
        }

        .expertise-wheel {
          display: block;
          width: 100%;
          height: auto;
          overflow: visible;
        }

        .wheel-slider {
          mask-image: linear-gradient(to bottom, #000 0%, #000 67%, transparent 94%);
          -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 67%, transparent 94%);
        }

        .expertise-dial::after {
          content: ''; position: absolute; inset: auto 0 0; height: 150px;
          background: linear-gradient(to bottom, transparent, var(--wheel-ground));
          pointer-events: none; z-index: 6;
        }
        @media (max-width: 639px) {
          .expertise-wheel .wheel-segment__label { font-size: 18px; letter-spacing: -0.025em; }
          .dial-copy > div { gap: 6px; margin-top: 16px; }
          .dial-tool { font-size: 10px; padding: 5px 9px; }
          .expertise-dial::after { height: 75px; }
        }
        .wheel-rotor {
          will-change: transform;
        }

        .wheel-segment {
          cursor: pointer;
          color: var(--wheel-ink);
        }

        .wheel-segment__shape {
          fill: var(--wheel-inactive);
          stroke: var(--wheel-ground);
          stroke-width: 2;
          transition: fill 360ms ease, opacity 360ms ease;
        }

        .wheel-segment:hover .wheel-segment__shape {
          fill: var(--wheel-hover);
        }

        .wheel-segment.is-active .wheel-segment__shape {
          fill: var(--wheel-active);
        }

        .wheel-segment.is-active {
          color: var(--wheel-active-ink);
        }

        .wheel-segment__icon {
          color: currentColor;
        }

        .wheel-segment__label {
          fill: currentColor;
          font-family: var(--font-sans);
          font-size: 13px;
          font-weight: 650;
          letter-spacing: -0.01em;
          text-anchor: middle;
        }

        .wheel-rim {
          fill: none;
          stroke: var(--wheel-rim);
          stroke-width: 1;
        }

        .wheel-rim--inner {
          opacity: 0.55;
        }

        .wheel-baseline {
          fill: none;
          stroke: var(--wheel-rim);
          stroke-width: 1;
        }

        .wheel-pointer {
          fill: var(--wheel-active);
          transition: fill 360ms ease;
        }

        .wheel-slider:focus-visible {
          outline: none;
        }

        .wheel-slider:focus-visible .wheel-rim {
          stroke: var(--wheel-active);
          stroke-width: 2;
        }

        .wheel-slider:focus-visible .wheel-pointer {
          filter: drop-shadow(0 0 5px var(--wheel-rim));
        }

        .dial-copy {
          animation: dial-copy-in 520ms cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        .dial-tool {
          animation: dial-tool-in 420ms cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        .dial-tool {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          vertical-align: middle;
          line-height: 1;
        }
        .dial-tool img {
          display: block;
          width: 16px;
          height: 16px;
          flex: 0 0 16px;
          object-fit: contain;
        }
        .dial-tool > span {
          display: inline-flex;
          align-items: center;
          min-height: 16px;
          line-height: 16px;
        }
        .dial-tool__logo--light { filter: brightness(0) invert(1); }
        /* brand-tinted logo: the source glyph is a CSS mask, the brand hex is
           the fill, so monochrome marks keep their real silhouette + colour */
        .dial-tool__mask {
          display: block;
          width: 16px;
          height: 16px;
          flex: 0 0 16px;
          -webkit-mask-repeat: no-repeat;
          mask-repeat: no-repeat;
          -webkit-mask-position: center;
          mask-position: center;
          -webkit-mask-size: contain;
          mask-size: contain;
        }

        .expertise-dial ::selection {
          background: rgba(113, 113, 122, 0.24);
        }

        @keyframes dial-copy-in {
          from { opacity: 0; transform: translateY(12px); filter: blur(4px); }
          to { opacity: 1; transform: translateY(0); filter: blur(0); }
        }

        @keyframes dial-tool-in {
          from { opacity: 0; transform: translateY(5px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @media (max-width: 360px) {
          .dial-copy h3 { font-size: 25px; }
          .dial-copy p { font-size: 12px; line-height: 1.5; }
          .dial-copy .dial-tool { padding: 4px 8px; min-height: 28px; font-size: 10px; }
          .wheel-slider { width: 138vw; bottom: -35px; }
        }

        @media (max-height: 620px) and (min-width: 640px) {
          .dial-copy h3 { font-size: 28px; }
          .dial-copy p { font-size: 12px; max-width: 640px; }
          .dial-copy > div { margin-top: 10px; }
          .wheel-slider { width: 90vw; bottom: -170px; }
        }

        @media (prefers-reduced-motion: reduce) {
          .dial-copy,
          .dial-tool {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}

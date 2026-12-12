import { useEffect, useRef, useState } from 'react';
import TechText from '../reactbits/TechText';
import useIsDesktop from '../../hooks/useIsDesktop';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';
import { useTheme } from '../../context/ThemeContext';
import { GRAPHITE_COLORS } from '../../data/profile';

interface SectionHeadingProps {
  title: string;
  /** Mono index printed above the title, e.g. "01 — PROFILE". */
  index?: string;
  /** Center at every breakpoint (default: centred on mobile, left from lg). */
  centered?: boolean;
  className?: string;
}

/**
 * Shared section title. Same TechText recipe as the Hero wordmark and
 * "The Journey" — centred on mobile, left-aligned from `lg` up (unless
 * `centered` is set).
 */
export default function SectionHeading({
  title,
  index,
  centered = false,
  className = '',
}: SectionHeadingProps) {
  const { isDark } = useTheme();
  const isDesktop = useIsDesktop(1024);
  const reducedMotion = usePrefersReducedMotion();
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(reducedMotion);

  // Mount the TechText only when the heading first scrolls into view, so
  // its metrics intro plays for the reader instead of unseen at page load.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || reducedMotion) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.25, rootMargin: '0px 0px -6% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reducedMotion]);

  return (
    <div
      ref={wrapRef}
      className={`flex w-full flex-col items-center text-center ${
        centered ? '' : 'lg:items-start lg:text-left'
      } ${className}`}
    >
      {index && (
        <p className="mb-4 font-[var(--font-mono)] text-[11px] font-medium tracking-[0.24em] text-[#71717a] uppercase dark:text-zinc-500">
          {index}
        </p>
      )}

      <h2 className="sr-only">{title}</h2>

      <div className="h-[84px] w-full sm:h-[102px] lg:h-[126px]">
        {inView && (
        <TechText
          text={title}
          fontFamily="Space Grotesk, Inter, system-ui, sans-serif"
          fontWeight={700}
          fontSize={isDesktop ? 76 : 48}
          letterSpacing={-0.04}
          align={isDesktop && !centered ? 'left' : 'center'}
          color={isDark ? '#f4f4f5' : GRAPHITE_COLORS.primary}
          accentColor={GRAPHITE_COLORS.secondary}
          reveal="letter"
          reach={160}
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
          introDuration={1.6}
          inset={2}
          className="h-[84px] sm:h-[102px] lg:h-[126px]"
        />
        )}
      </div>
    </div>
  );
}

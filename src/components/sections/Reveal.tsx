import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Stagger in milliseconds. */
  delay?: number;
}

/**
 * Scroll-in reveal for editorial blocks. Collapses to a plain render when the
 * reader asks for reduced motion.
 */
export default function Reveal({ children, className = '', delay = 0 }: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const [visible, setVisible] = useState(reducedMotion);

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.16, rootMargin: '0px 0px -8% 0px' },
    );

    io.observe(el);
    return () => io.disconnect();
  }, [reducedMotion]);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`${className} transition-[opacity,transform,filter] duration-700 ease-out will-change-transform ${
        visible
          ? 'translate-y-0 scale-100 opacity-100 blur-none'
          : 'translate-y-6 scale-[0.985] opacity-0 blur-[6px]'
      }`}
    >
      {children}
    </div>
  );
}

import { useId, type CSSProperties, type ReactNode } from 'react';

interface CircularTextProps {
  /** Text laid out around the ring. End with a separator for a seamless loop. */
  text: string;
  /** Diameter of the ring in px. */
  size?: number;
  fontSize?: number;
  fontWeight?: number;
  /** Seconds per full turn. */
  duration?: number;
  color?: string;
  /** Draws a thin inner circle. */
  ring?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Centered content (icon / label). */
  children?: ReactNode;
}

/**
 * Dependency-free circular text ring (SVG textPath) — the same idea as the
 * React Bits Circular Text, but stays inside the Graphite design system and
 * needs no `motion` package.
 */
export default function CircularText({
  text,
  size = 140,
  fontSize = 13,
  fontWeight = 600,
  duration = 24,
  color = 'currentColor',
  ring = true,
  className = '',
  style,
  children,
}: CircularTextProps) {
  const id = useId();
  const radius = size / 2 - fontSize * 0.9;

  return (
    <div
      className={`relative inline-flex items-center justify-center ${className}`}
      style={{ width: size, height: size, ...style }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="animate-spin block"
        style={{ animationDuration: `${duration}s` }}
        aria-hidden="true"
      >
        <defs>
          <path
            id={id}
            d={`M ${size / 2},${size / 2} m -${radius},0 a ${radius},${radius} 0 1,1 ${radius * 2},0 a ${radius},${radius} 0 1,1 -${radius * 2},0`}
            fill="none"
          />
        </defs>
        {ring && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius - fontSize * 0.55}
            fill="none"
            stroke={color}
            strokeOpacity={0.28}
            strokeWidth={1}
          />
        )}
        <text
          fill={color}
          fontSize={fontSize}
          fontWeight={fontWeight}
          letterSpacing="0.16em"
          style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
        >
          <textPath href={`#${id}`}>{text}</textPath>
        </text>
      </svg>
      {children && (
        <span className="absolute inset-0 flex items-center justify-center">{children}</span>
      )}
    </div>
  );
}

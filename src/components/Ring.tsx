import { useEffect, useState, type ReactNode } from 'react';
import { prefersReducedMotion } from '../hooks/useMotion';
import { colors } from '../styles/tokens';

/** Circular progress (timer ring, consistency ring, steps ring). */
export function Ring({
  value,
  size = 96,
  stroke = 10,
  color = colors.pink.ink,
  track = 'rgb(var(--c-blue-100))',
  children,
  label,
  timer,
}: {
  /** 0..1 */
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: ReactNode;
  label: string;
  /** Per-second countdown rings use a short linear tween; others sweep in with an ease-out. */
  timer?: boolean;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const target = Math.min(1, Math.max(0, value));
  // Sweep in from empty on first paint (skipped for timers and reduced motion).
  const [armed, setArmed] = useState(() => !!timer || prefersReducedMotion());
  useEffect(() => {
    if (armed) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setArmed(true)));
    return () => cancelAnimationFrame(id);
  }, [armed]);
  const v = armed ? target : 0;
  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={label}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" style={{ stroke: track }} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          style={{ stroke: color, transition: timer ? 'stroke-dashoffset 250ms linear' : 'stroke-dashoffset 1000ms var(--ease-out-expo)' }}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

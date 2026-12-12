import { useCountUp } from '../hooks/useMotion';

/** A number that counts up to its value (digits stay tabular so nothing jitters). */
export function CountUp({
  value,
  duration,
  decimals = 0,
  group,
  className,
}: {
  value: number;
  duration?: number;
  decimals?: number;
  group?: boolean;
  className?: string;
}) {
  const v = useCountUp(value, duration);
  return (
    <span className={className} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {decimals ? v.toFixed(decimals) : group ? Math.round(v).toLocaleString('en-US') : Math.round(v)}
    </span>
  );
}

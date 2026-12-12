import { useRef, useState, type ReactNode, type PointerEvent } from 'react';
import { vibrate } from '../hooks/feedback';
import { cx } from './ui';

/**
 * Direct manipulation: drag a row toward the left edge to commit an action.
 * The content follows the finger, a coloured layer reveals the action, a tiny haptic
 * tick fires when the threshold is crossed, and releasing early springs back.
 * Gestures are never the only way: callers keep a plain button for the same action.
 */
export function SwipeAction({
  children,
  onCommit,
  label,
  icon,
  tone = 'mint',
  threshold = 96,
  disabled,
  className,
}: {
  children: ReactNode;
  onCommit: () => void;
  /** Revealed behind the content, e.g. «سجّلي». */
  label: string;
  icon: ReactNode;
  tone?: 'mint' | 'pink';
  threshold?: number;
  disabled?: boolean;
  className?: string;
}) {
  const [dx, setDx] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'drag' | 'release'>('idle');
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const crossed = useRef(false);
  const dragging = useRef(false);

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || (e.target as HTMLElement).closest('button, a, [role=button]')) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    crossed.current = false;
    dragging.current = false;
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const s = start.current;
    if (!s) return;
    const mx = e.clientX - s.x;
    const my = e.clientY - s.y;
    if (!dragging.current) {
      if (Math.abs(mx) < 10 || Math.abs(mx) < Math.abs(my) * 1.4) return;
      dragging.current = true;
      try {
        e.currentTarget.setPointerCapture(s.id);
      } catch {
        /* ignore */
      }
      setPhase('drag');
    }
    // Only leftward; rubber-band past the threshold.
    const raw = Math.min(0, mx);
    const eased = raw < -threshold ? -threshold - (-raw - threshold) * 0.25 : raw;
    setDx(eased);
    const now = -raw >= threshold;
    if (now !== crossed.current) {
      crossed.current = now;
      vibrate(8);
    }
  };
  const end = () => {
    const s = start.current;
    start.current = null;
    if (!s || !dragging.current) return;
    dragging.current = false;
    const commit = crossed.current;
    setPhase('release');
    setDx(0);
    if (commit) onCommit();
    window.setTimeout(() => setPhase('idle'), 260);
  };

  const progress = Math.min(1, -dx / threshold);
  return (
    <div
      className={cx('relative overflow-hidden rounded-xl', className)}
      style={{ touchAction: 'pan-y' }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
      data-swipe={phase}
    >
      <div
        aria-hidden="true"
        className={cx(
          'absolute inset-y-0 right-0 flex items-center justify-end gap-2 rounded-xl px-5 font-bold',
          tone === 'mint' ? 'bg-success-bg text-success' : 'bg-pink-100 text-pink-ink',
        )}
        style={{ left: 0, opacity: 0.25 + 0.75 * progress }}
      >
        <span
          style={{ transform: `scale(${0.8 + 0.3 * progress})`, transition: 'transform 120ms' }}
          className="inline-flex items-center gap-2"
        >
          {label}
          {icon}
        </span>
      </div>
      <div
        className="relative bg-bg"
        style={{
          transform: `translateX(${dx}px)`,
          transition: phase === 'drag' ? 'none' : 'transform 320ms var(--ease-spring)',
        }}
      >
        {children}
      </div>
    </div>
  );
}

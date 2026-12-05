import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { vibrate } from '../hooks/feedback';
import { prefersReducedMotion } from '../hooks/useMotion';
import { Icon, type IconName } from './Icon';
import { cx } from './ui';

/**
 * Long-press to confirm: a fill sweeps across while the finger stays down, and the action
 * fires only when it completes. Releasing early cancels (nothing happens, nothing to undo).
 * Keyboard and assistive-tech activation confirm immediately, since holding is a touch affordance.
 */
export function HoldButton({
  title,
  body,
  icon,
  onConfirm,
  holdMs = 1000,
  className,
  children,
}: {
  title: string;
  body?: string;
  icon: IconName;
  onConfirm: () => void;
  holdMs?: number;
  className?: string;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const raf = useRef(0);
  const t0 = useRef(0);
  const [holding, setHolding] = useState(false);
  const ms = prefersReducedMotion() ? Math.min(holdMs, 600) : holdMs;

  const setP = (p: number) => ref.current?.style.setProperty('--hold', String(p));
  const stop = () => {
    cancelAnimationFrame(raf.current);
    setHolding(false);
    setP(0);
  };
  const tick = (now: number) => {
    const p = Math.min(1, (now - t0.current) / ms);
    setP(p);
    if (p >= 1) {
      cancelAnimationFrame(raf.current);
      setHolding(false);
      vibrate([20, 40, 20]);
      onConfirm();
      window.setTimeout(() => setP(0), 250);
      return;
    }
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onConfirm();
    }
  };

  return (
    <button
      ref={ref}
      type="button"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        t0.current = performance.now();
        setHolding(true);
        vibrate(8);
        raf.current = requestAnimationFrame(tick);
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={onKey}
      onClick={(e) => {
        // detail === 0 → activated by assistive tech without a pointer: confirm at once.
        if (e.detail === 0) onConfirm();
      }}
      className={cx(
        'hold-btn pressable flex min-h-tap-lg w-full items-center gap-3 rounded-xl bg-surface p-3 text-start shadow-soft transition-transform',
        holding && 'is-holding',
        className,
      )}
    >
      <span className="hold-fill" aria-hidden="true" />
      <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-danger-bg text-danger">
        <Icon name={icon} />
      </span>
      <span className="flex-1">
        <span className="block font-semibold">{title}</span>
        {body && <span className="block text-caption text-muted">{body}</span>}
        <span className="block text-caption font-semibold text-danger">اضغطي مطولًا للتأكيد</span>
      </span>
      {children}
    </button>
  );
}

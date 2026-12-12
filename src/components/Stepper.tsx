import { useEffect, useId, useRef, useState } from 'react';
import { vibrate } from '../hooks/feedback';
import { Icon } from './Icon';
import { cx } from './ui';

/** Converts Arabic-Indic digits and comma decimal to a JS number. */
export function parseNumber(s: string): number | null {
  const ascii = s
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[٫,]/g, '.')
    .replace(/[^\d.]/g, '');
  if (!ascii) return null;
  const n = Number(ascii);
  return Number.isFinite(n) ? n : null;
}

export function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
}

/**
 * Big +/− stepper for glanceable input (Fitts + error prevention).
 * Free typing is still possible by tapping the number.
 * RTL: "−" sits at the start (right), "+" at the end (left).
 */
export function Stepper({
  label,
  value,
  onChange,
  step,
  min = 0,
  max = 999,
  unit,
  size = 'lg',
  quick,
  invalid,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step: number;
  min?: number;
  max?: number;
  unit?: string;
  size?: 'lg' | 'md';
  /** Quick-pick values: long-press the number, or tap ⋯, to show them as chips. */
  quick?: readonly number[];
  /** Inline validation: red outline, one shake, and the message read out. */
  invalid?: string;
}) {
  const id = useId();
  const [text, setText] = useState(fmt(value));
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (!editing) setText(fmt(value));
  }, [value, editing]);
  // Soft «tick» when the number changes (+/− or a new prescription). Skipped under reduced motion.
  const inputRef = useRef<HTMLInputElement>(null);
  const prev = useRef(value);
  useEffect(() => {
    const el = inputRef.current;
    const dir = value > prev.current ? -1 : 1;
    prev.current = value;
    if (!el || editing || typeof el.animate !== 'function') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    el.animate(
      [
        { transform: `translateY(${dir * 6}px) scale(0.92)`, opacity: 0.4 },
        { transform: 'translateY(0) scale(1.04)', opacity: 1, offset: 0.7 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 220, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n * 100) / 100));
  const commit = () => {
    setEditing(false);
    const n = parseNumber(text);
    if (n === null) setText(fmt(value));
    else onChange(clamp(n));
  };
  const big = size === 'lg';
  const [showQuick, setShowQuick] = useState(false);
  const lp = useRef<number | undefined>(undefined);
  const startPress = () => {
    if (!quick?.length) return;
    lp.current = window.setTimeout(() => {
      lp.current = undefined;
      inputRef.current?.blur();
      setShowQuick(true);
      vibrate(12);
    }, 480);
  };
  const stopPress = () => {
    if (lp.current !== undefined) window.clearTimeout(lp.current);
    lp.current = undefined;
  };

  return (
    <div className="flex flex-col items-stretch gap-1">
      <div className="flex items-center justify-center gap-1">
        <label htmlFor={id} className="text-center text-caption font-semibold text-muted">
          {label}
        </label>
        {quick && quick.length > 0 && (
          <button
            type="button"
            aria-label={`${label}: قيم سريعة`}
            aria-expanded={showQuick}
            onClick={() => setShowQuick((v) => !v)}
            className="pressable -my-2 inline-flex h-11 w-11 items-center justify-center rounded-full text-blue-ink"
          >
            <Icon name="more" size={18} />
          </button>
        )}
      </div>
      <div
        key={invalid ? `bad-${invalid}` : 'ok'}
        className={cx(
          'flex items-center justify-between gap-2 rounded-xl bg-surface p-2 shadow-soft',
          invalid && 'anim-shake outline outline-2 outline-danger',
        )}
      >
        <button
          type="button"
          aria-label={`${label}: أقل`}
          onClick={() => onChange(clamp(value - step))}
          disabled={value <= min}
          className={cx(
            'pressable inline-flex shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-ink disabled:opacity-40',
            big ? 'h-14 w-14' : 'h-12 w-12',
          )}
        >
          <Icon name="minus" size={28} />
        </button>
        <div
          className="flex min-w-0 flex-1 items-baseline justify-center gap-1"
          onPointerDown={startPress}
          onPointerUp={stopPress}
          onPointerLeave={stopPress}
          onPointerCancel={stopPress}
        >
          <input
            ref={inputRef}
            id={id}
            inputMode="decimal"
            enterKeyHint="done"
            autoComplete="off"
            value={text}
            onFocus={(e) => {
              setEditing(true);
              e.currentTarget.select();
            }}
            onChange={(e) => setText(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
            dir="ltr"
            className={cx(
              'num w-full min-w-0 bg-transparent text-center font-bold leading-none outline-none',
              big ? 'text-[2.75rem]' : 'text-[2.25rem]',
            )}
            aria-invalid={invalid ? true : undefined}
            aria-describedby={[unit ? `${id}-u` : null, invalid ? `${id}-e` : null].filter(Boolean).join(' ') || undefined}
          />
          {unit && (
            <span id={`${id}-u`} className="shrink-0 text-body font-semibold text-muted">
              {unit}
            </span>
          )}
        </div>
        <button
          type="button"
          aria-label={`${label}: أكثر`}
          onClick={() => onChange(clamp(value + step))}
          disabled={value >= max}
          className={cx(
            'pressable inline-flex shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-ink disabled:opacity-40',
            big ? 'h-14 w-14' : 'h-12 w-12',
          )}
        >
          <Icon name="plus" size={28} />
        </button>
      </div>
      {invalid && (
        <p id={`${id}-e`} role="alert" className="text-center text-caption font-semibold text-danger">
          {invalid}
        </p>
      )}
      {showQuick && quick && quick.length > 0 && (
        <div role="group" aria-label={`${label}: قيم سريعة`} className="quick-row flex flex-wrap justify-center gap-2 pt-1">
          {quick.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                onChange(clamp(q));
                setShowQuick(false);
              }}
              className="pressable num min-h-tap min-w-tap rounded-full bg-blue-100 px-4 font-bold text-blue-ink"
            >
              {fmt(q)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

import { forwardRef, useId, useState, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { DuoIcon, DuoTile, type DuoName, type DuoTone } from './DuoIcon';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
export { cx };

/** Bidi-isolated number/range/unit: «3 × 12», «15–20», «17.5 كجم» never flip. */
export function Num({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <bdi dir="ltr" className={cx('num', className)}>
      {children}
    </bdi>
  );
}

const NUM = String.raw`\d+(?:[.,]\d+)?%?`;
const RANGE = new RegExp(`([+−]${NUM}(?:\\s*[–×]\\s*[+−]?${NUM})*|${NUM}(?:\\s*[–×]\\s*[+−]?${NUM})+\\+?|${NUM}\\+)`, 'g');

/**
 * Renders Arabic text and isolates every number range / product
 * («40–45», «3 × 12», «18–28%») so the bidi algorithm can't flip it to «45–40».
 */
/** Splits text: odd indices are number ranges to isolate. */
export function splitRanges(s: string): string[] {
  return s.split(RANGE);
}

export function T({ children }: { children: string }) {
  const parts = splitRanges(children);
  if (parts.length === 1) return <>{children}</>;
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <bdi key={i} dir="ltr" className="num">
            {part}
          </bdi>
        ) : (
          part
        ),
      )}
    </>
  );
}

/** «15 كجم × 12» — numbers isolated individually, Arabic unit outside the isolates. */
export function KgReps({ kg, reps, className }: { kg: string | number; reps?: number; className?: string }) {
  return (
    <span className={className}>
      <Num>{kg}</Num> كجم
      {reps !== undefined && (
        <>
          {' × '}
          <Num>{reps}</Num>
        </>
      )}
    </span>
  );
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent';
type Size = 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  iconEnd?: IconName;
  block?: boolean;
  /** Async work in flight: spinner replaces the icon, taps are ignored. */
  loading?: boolean;
  /** Work just finished: the icon morphs into a drawn tick. */
  success?: boolean;
}

const variantCls: Record<Variant, string> = {
  primary: 'btn-rose text-white',
  accent: 'bg-rose text-white shadow-soft hover:bg-[#953150] active:bg-[#852b47]',
  secondary: 'bg-surface text-navy border-2 border-line hover:border-blue-300 active:bg-blue-100',
  ghost: 'bg-transparent text-blue-ink hover:bg-blue-100 active:bg-blue-100',
  danger: 'bg-danger-bg text-danger border-2 border-transparent active:bg-[#f9d3cf]',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', icon, iconEnd, block, loading, success, className, children, type = 'button', onClick, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-busy={loading || undefined}
      onClick={loading ? undefined : onClick}
      className={cx(
        'pressable inline-flex select-none items-center justify-center gap-2 rounded-lg px-5 font-semibold',
        'disabled:cursor-not-allowed disabled:opacity-45',
        size === 'lg' ? 'min-h-tap-lg text-heading' : 'min-h-tap text-body',
        block && 'w-full',
        loading && 'cursor-progress opacity-80',
        variant === 'secondary' && 'btn-sweep',
        variantCls[variant],
        (variant === 'primary' || variant === 'accent') && 'ripple',
        className,
      )}
      {...rest}
    >
      {loading ? (
        <span className="spinner btn-state-in" aria-hidden="true" />
      ) : success ? (
        <svg
          width={size === 'lg' ? 24 : 20}
          height={size === 'lg' ? 24 : 20}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="btn-state-in"
          aria-hidden="true"
        >
          <path className="check-draw" d="M4 12.5l5 5L20 6.5" />
        </svg>
      ) : (
        icon && <Icon name={icon} size={size === 'lg' ? 24 : 20} />
      )}
      {children}
      {iconEnd && <Icon name={iconEnd} size={size === 'lg' ? 24 : 20} />}
    </button>
  );
});

export function IconButton({
  icon,
  label,
  className,
  tone = 'plain',
  ...rest
}: { icon: IconName; label: string; tone?: 'plain' | 'soft' } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'pressable inline-flex min-h-tap min-w-tap items-center justify-center rounded-full',
        tone === 'soft' ? 'bg-surface text-navy shadow-soft' : 'text-navy hover:bg-blue-100',
        'disabled:opacity-45',
        className,
      )}
      {...rest}
    >
      <Icon name={icon} />
    </button>
  );
}

export function Chip({
  children,
  selected,
  icon,
  tone = 'blue',
  className,
  ...rest
}: {
  selected?: boolean;
  icon?: IconName;
  tone?: 'blue' | 'pink' | 'neutral';
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  const toneCls =
    tone === 'pink'
      ? selected
        ? 'bg-rose text-white border-rose'
        : 'bg-pink-100 text-pink-ink border-pink-100'
      : tone === 'neutral'
        ? selected
          ? 'bg-ink text-white border-ink'
          : 'bg-surface text-navy border-line'
        : selected
          ? 'bg-sky text-white border-sky'
          : 'bg-blue-100 text-blue-ink border-blue-100';
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cx(
        'pressable inline-flex min-h-tap items-center gap-1.5 rounded-full border-2 px-4 font-semibold',
        selected && 'chip-on',
        toneCls,
        className,
      )}
      {...rest}
    >
      {icon && <Icon name={icon} size={18} />}
      {children}
      {selected && <Icon name="check" size={16} className="chip-check -me-1" />}
    </button>
  );
}

export function Card({
  children,
  className,
  as: As = 'section',
}: {
  children: ReactNode;
  className?: string;
  as?: 'section' | 'div' | 'article' | 'li';
}) {
  return (
    <As
      className={cx(
        'rounded-xl border border-line/40 bg-surface shadow-soft',
        !/(^|\s)p-0(\s|$)/.test(className ?? '') && 'p-4',
        className,
      )}
    >
      {children}
    </As>
  );
}

/** Tinted note box (one place for the repeated «rounded + soft tint + p-3» pattern). Callers set text color. */
export function Callout({
  tone = 'blue',
  outlined,
  as: As = 'div',
  className,
  children,
  ...rest
}: {
  tone?: 'blue' | 'pink';
  outlined?: boolean;
  as?: 'div' | 'p';
  className?: string;
  children: ReactNode;
} & Omit<HTMLAttributes<HTMLElement>, 'className' | 'children'> &
  Record<`data-${string}`, string | boolean | undefined>) {
  return (
    <As
      className={cx(
        'rounded-xl p-3',
        tone === 'pink' ? 'bg-pink-100' : 'bg-blue-100',
        outlined && (tone === 'pink' ? 'border-2 border-pink-400' : 'border-2 border-blue-400'),
        className,
      )}
      {...rest}
    >
      {children}
    </As>
  );
}

export function Badge({
  children,
  tone = 'blue',
  icon,
  className,
}: {
  children: ReactNode;
  tone?: 'blue' | 'pink' | 'success' | 'warning' | 'neutral';
  icon?: IconName;
  className?: string;
}) {
  const t = {
    blue: 'bg-blue-100 text-blue-ink',
    pink: 'bg-pink-100 text-pink-ink',
    success: 'bg-success-bg text-success',
    warning: 'bg-warning-bg text-warning',
    neutral: 'bg-bg text-muted border border-line',
  }[tone];
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-caption font-semibold', t, className)}>
      {icon && <Icon name={icon} size={14} />}
      {children}
    </span>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1 rounded-lg bg-blue-100 p-1">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cx(
              'pressable min-h-tap flex-1 rounded-md px-3 font-semibold',
              on ? 'bg-surface text-navy shadow-soft' : 'text-blue-ink',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Set dots ●●○ — filled = done, ring = current, outline = left. Shape + text, not colour only. */
export function ProgressDots({ total, done, current, label }: { total: number; done: number; current?: number; label: string }) {
  return (
    <div className="flex items-center gap-1.5" role="img" aria-label={label}>
      {Array.from({ length: total }, (_, i) => {
        const isDone = i < done;
        const isCur = i === (current ?? done);
        return (
          <span
            key={i}
            className={cx(
              'inline-block h-3 w-3 rounded-full border-2 transition-colors duration-base',
              isDone ? 'dot-done border-pink-ink bg-pink-ink' : isCur ? 'border-pink-ink bg-pink-100' : 'border-[#9AA6B8] bg-surface',
            )}
          />
        );
      })}
    </div>
  );
}

export function EmptyState({ icon = 'info', title, body, action }: { icon?: IconName; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl bg-surface p-6 text-center shadow-soft">
      <span className="gradient-tile float-idle inline-flex h-14 w-14 items-center justify-center rounded-full text-blue-ink">
        <Icon name={icon} size={28} />
      </span>
      <h3 className="text-heading">{title}</h3>
      {body && <p className="text-muted">{body}</p>}
      {action}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cx('skeleton rounded-lg', className)} />;
}

export function Disclosure({
  title,
  defaultOpen,
  children,
  icon,
  hint,
}: {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
  icon?: IconName;
  /** Small summary shown while collapsed. */
  hint?: string;
}) {
  const [open, setOpen] = useState(!!defaultOpen);
  const id = useId();
  return (
    <div className="rounded-xl bg-surface shadow-soft">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="pressable flex min-h-tap w-full items-center gap-2 rounded-xl px-4 text-start font-semibold"
      >
        {icon && <Icon name={icon} size={20} className="text-blue-ink" />}
        <span className="flex-1">
          {title}
          {hint && !open && <span className="block text-caption font-normal text-muted">{hint}</span>}
        </span>
        <Icon name="down" size={20} className={cx('chevron text-muted', open && 'is-open')} />
      </button>
      <div id={id} className={cx('collapse', open && 'is-open')}>
        <div className="collapse-inner">
          <div className="px-4 pb-4">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function SectionTitle({
  children,
  action,
  duo,
  tone = 'pink',
}: {
  children: ReactNode;
  action?: ReactNode;
  duo?: DuoName;
  tone?: DuoTone;
}) {
  return (
    <div className="mb-2 mt-6 flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-heading">
        {duo && <DuoIcon name={duo} tone={tone} size={26} className="text-navy" />}
        {children}
      </h2>
      {action}
    </div>
  );
}

/** Generic list row (navigation). */
export function RowLink({
  title,
  subtitle,
  icon,
  duo,
  tone = 'blue',
  onClick,
  trailing,
}: {
  title: string;
  subtitle?: string;
  icon?: IconName;
  duo?: DuoName;
  tone?: DuoTone;
  onClick: () => void;
  trailing?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="pressable tap-glow flex min-h-tap-lg w-full items-center gap-3 rounded-lg px-3 py-2 text-start hover:bg-bg"
    >
      {duo ? (
        <DuoTile name={duo} tone={tone} />
      ) : (
        icon && (
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-blue-100 text-blue-ink">
            <Icon name={icon} size={22} />
          </span>
        )
      )}
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        {subtitle && <span className="block text-caption text-muted">{subtitle}</span>}
      </span>
      {trailing}
      <Icon name="next" size={20} className="shrink-0 text-muted" />
    </button>
  );
}

/** Toggle row (role="switch"), state shown by text + position, not colour only. */
export function SwitchRow({
  label,
  description,
  checked,
  onChange,
  icon,
  duo,
  tone = 'blue',
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  icon?: IconName;
  duo?: DuoName;
  tone?: DuoTone;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="pressable flex min-h-tap-lg w-full items-center gap-3 rounded-lg px-3 py-2 text-start hover:bg-bg"
    >
      {duo ? (
        <DuoTile name={duo} tone={tone} />
      ) : (
        icon && (
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-blue-100 text-blue-ink">
            <Icon name={icon} size={22} />
          </span>
        )
      )}
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{label}</span>
        {description && <span className="block text-caption text-muted">{description}</span>}
      </span>
      <span
        aria-hidden="true"
        className={cx('relative h-8 w-14 shrink-0 rounded-full transition-colors duration-base', checked ? 'bg-pink-ink' : 'bg-[#B7C2D3]')}
      >
        <span
          className={cx(
            'switch-knob absolute top-1 h-6 w-6 rounded-full bg-surface shadow transition-all duration-base',
            checked ? 'start-7' : 'start-1',
          )}
        />
      </span>
    </button>
  );
}

/** Check row for checklists (habits, InBody conditions). */
export function CheckRow({
  label,
  checked,
  onChange,
  children,
  duo,
  tone = 'pink',
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  children?: ReactNode;
  duo?: DuoName;
  tone?: DuoTone;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="pressable flex min-h-tap-lg w-full items-center gap-3 rounded-lg px-3 py-2 text-start hover:bg-bg"
    >
      <span
        aria-hidden="true"
        className={cx(
          'check-box inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border-2 transition-colors duration-fast',
          checked ? 'is-on border-leaf bg-leaf text-white' : 'border-[#9AA6B8] bg-surface',
        )}
      >
        {checked && (
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path className="check-draw" d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        )}
      </span>
      {duo && <DuoIcon name={duo} tone={tone} size={26} className="text-navy" />}
      <span className="min-w-0 flex-1 font-semibold">{label}</span>
      {children}
    </button>
  );
}

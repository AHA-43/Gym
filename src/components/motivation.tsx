import { useMemo } from 'react';
import { DAYS, WEEKDAYS_AR, dayIdForWeekday } from '../data/days';
import { PHASES, PROGRAM_WEEKS } from '../data/program';
import type { Achievement } from '../logic/achievements';
import { addDays, weekdayOf } from '../logic/dates';
import { colors } from '../styles/tokens';
import { Icon, type IconName } from './Icon';
import { Num, cx } from './ui';
import { DuoIcon, type DuoName } from './DuoIcon';

const BADGE_DUO: Record<string, DuoName> = {
  'first-step': 'sneaker',
  three: 'flame',
  'full-week': 'crown',
  ten: 'dumbbell',
  'first-pr': 'trophy',
  'ten-prs': 'medal',
  explorer: 'map',
  organized: 'gear',
  honest: 'shield',
  listen: 'leaf',
  'cardio-150': 'heart',
  measured: 'tape',
  'perfect-day': 'sparkle',
  'phase-1': 'flower',
  tonnage: 'muscle',
};

/**
 * Lightweight CSS confetti (no canvas, no library). Purely decorative:
 * aria-hidden, and hidden entirely under prefers-reduced-motion.
 */
export function Confetti({ pieces = 44 }: { pieces?: number }) {
  const bits = useMemo(
    () =>
      Array.from({ length: pieces }, (_, i) => ({
        left: (i * 37) % 100,
        delay: (i % 11) * 0.06,
        dur: 1.6 + ((i * 13) % 9) / 10,
        rot: (i * 47) % 360,
        drift: ((i * 29) % 60) - 30,
        color: [colors.pink[400], colors.blue[500], colors.pink[600], colors.blue[300], '#F6C453'][i % 5],
        w: 6 + (i % 3) * 2,
        round: i % 4 === 0,
      })),
    [pieces],
  );
  return (
    <div aria-hidden="true" className="confetti pointer-events-none fixed inset-0 z-[55] overflow-hidden">
      {bits.map((b, i) =>
        i % 6 === 0 ? (
          <span
            key={i}
            className="heart-piece"
            style={{
              left: `${b.left}%`,
              color: i % 12 === 0 ? colors.pink[600] : colors.pink[400],
              animationDelay: `${b.delay}s`,
              animationDuration: `${b.dur + 0.4}s`,
              ['--rot' as string]: `${b.rot / 6}deg`,
              ['--drift' as string]: `${b.drift}px`,
            }}
          >
            ♥
          </span>
        ) : (
          <span
            key={i}
            style={{
              left: `${b.left}%`,
              width: b.w,
              height: b.round ? b.w : b.w * 1.6,
              background: b.color,
              borderRadius: b.round ? '50%' : 2,
              animationDelay: `${b.delay}s`,
              animationDuration: `${b.dur}s`,
              ['--rot' as string]: `${b.rot}deg`,
              ['--drift' as string]: `${b.drift}px`,
            }}
          />
        ),
      )}
    </div>
  );
}

/** Decorative twinkling sparkles (aria-hidden). */
export function Sparkles({ className }: { className?: string }) {
  const star = 'M6,0 L7.2,4.8 L12,6 L7.2,7.2 L6,12 L4.8,7.2 L0,6 L4.8,4.8 Z';
  return (
    <svg aria-hidden="true" viewBox="0 0 60 40" className={className}>
      <path d={star} fill={colors.pink[400]} className="sparkle" transform="translate(4 6)" />
      <path
        d={star}
        fill={colors.blue[500]}
        className="sparkle"
        style={{ animationDelay: '0.8s' }}
        transform="translate(30 0) scale(0.7)"
      />
      <path
        d={star}
        fill={colors.pink[600]}
        className="sparkle"
        style={{ animationDelay: '1.5s' }}
        transform="translate(44 22) scale(0.9)"
      />
    </svg>
  );
}

const ICON: Record<Achievement['icon'], IconName> = {
  star: 'star',
  heart: 'heart',
  trophy: 'trophy',
  lift: 'lift',
  check: 'check',
  ruler: 'ruler',
  steps: 'steps',
  feather: 'feather',
  settings: 'settings',
  habits: 'habits',
};

/** Achievement medal. Locked ones show progress, never a "failed" state. */
export function AchievementTile({
  a,
  unlocked,
  current,
  target,
  size = 'md',
}: {
  a: Achievement;
  unlocked: boolean;
  current: number;
  target: number;
  size?: 'md' | 'lg';
}) {
  const pct = target ? Math.round((current / target) * 100) : 0;
  return (
    <div
      className={cx(
        'flex h-full flex-col items-center gap-1 rounded-xl p-3 text-center',
        unlocked ? 'bg-surface shadow-soft' : 'border-2 border-dashed border-line bg-bg',
      )}
    >
      <span
        className={cx(
          'relative inline-flex items-center justify-center rounded-full',
          size === 'lg' ? 'h-20 w-20' : 'h-14 w-14',
          unlocked ? 'medal text-white' : 'bg-surface text-muted',
        )}
      >
        {BADGE_DUO[a.id] ? (
          <DuoIcon
            name={BADGE_DUO[a.id]!}
            tone={unlocked ? 'sun' : 'blue'}
            size={size === 'lg' ? 42 : 30}
            className={unlocked ? 'text-white' : 'text-muted'}
          />
        ) : (
          <Icon name={ICON[a.icon]} size={size === 'lg' ? 38 : 26} />
        )}
        {!unlocked && (
          <svg className="absolute inset-0" viewBox="0 0 56 56" aria-hidden="true">
            <circle cx="28" cy="28" r="26" fill="none" stroke={colors.line} strokeWidth="3" />
            <circle
              cx="28"
              cy="28"
              r="26"
              fill="none"
              stroke={colors.pink.ink}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={163.4}
              strokeDashoffset={163.4 * (1 - pct / 100)}
              transform="rotate(-90 28 28)"
            />
          </svg>
        )}
      </span>
      <p className={cx('font-bold leading-tight', size === 'lg' ? 'text-heading' : 'text-body', !unlocked && 'text-muted')}>{a.title}</p>
      <p className="text-caption text-muted">{unlocked ? a.body : <Num>{`${current}/${target}`}</Num>}</p>
      <span className="sr-only">{unlocked ? 'محقق' : `باقي ${target - current}`}</span>
    </div>
  );
}

/** This week at a glance (Sun → Sat). Done days get a check; no "missed" marks. */
export function WeekStrip({
  weekStart,
  today,
  doneDates,
  pickable,
  onPick,
}: {
  weekStart: string;
  today: string;
  doneDates: ReadonlySet<string>;
  /** Past days she can tap to put (or remove) a ✓ by hand. */
  pickable?: ReadonlySet<string>;
  onPick?: (date: string) => void;
}) {
  return (
    <ol className="grid grid-cols-7 gap-1" aria-label="أيام الأسبوع">
      {Array.from({ length: 7 }, (_, i) => {
        const date = addDays(weekStart, i);
        const wd = weekdayOf(date);
        const id = dayIdForWeekday(wd);
        const done = doneDates.has(date);
        const isToday = date === today;
        const label = `${WEEKDAYS_AR[wd]}: ${id ? DAYS[id].nameAr : 'راحة'}${done ? '، تم' : ''}${isToday ? '، اليوم' : ''}`;
        const canPick = !!onPick && !!pickable?.has(date);
        const Wrap = canPick ? 'button' : 'div';
        return (
          <li key={date} aria-label={canPick ? undefined : label}>
            <Wrap
              {...(canPick
                ? {
                    type: 'button' as const,
                    onClick: () => onPick(date),
                    'aria-label': `${label}، ${done ? 'اضغطي لتعديل العلامة' : 'اضغطي لو رحتي النادي هذا اليوم'}`,
                  }
                : {})}
              className={cx('flex w-full flex-col items-center gap-1', canPick && 'pressable -my-1 rounded-lg py-1')}
            >
              <span className={cx('text-caption font-semibold', isToday ? 'text-pink-ink' : 'text-muted')} aria-hidden="true">
                {WEEKDAYS_AR[wd]!.replace('ال', '').slice(0, 3)}
              </span>
              <span
                aria-hidden="true"
                className={cx(
                  'inline-flex h-10 w-10 items-center justify-center rounded-full text-body font-bold transition-colors duration-base',
                  done
                    ? 'bg-leaf text-white'
                    : isToday
                      ? 'bg-rose text-white ring-4 ring-pink-100'
                      : id
                        ? 'bg-blue-100 text-blue-ink'
                        : 'bg-surface text-muted shadow-soft',
                )}
              >
                {done ? <Icon name="check" size={20} /> : (id ?? <Icon name="moon" size={18} />)}
              </span>
            </Wrap>
          </li>
        );
      })}
    </ol>
  );
}

/** 12-week journey: phases as segments, "you are here" marker. */
export function Journey({ week }: { week: number }) {
  const w = Math.min(Math.max(week, 0), PROGRAM_WEEKS);
  const phase = PHASES.find((p) => w >= p.weeks[0] && w <= p.weeks[1]);
  const left = phase ? phase.weeks[1] - w : 0;
  const pct = (w / PROGRAM_WEEKS) * 100;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <p className="font-bold">رحلتك</p>
        <p className="text-caption text-muted">
          الأسبوع <Num>{w}</Num> من <Num>{PROGRAM_WEEKS}</Num>
        </p>
      </div>
      <div className="relative mt-2" role="img" aria-label={`أنجزتي ${Math.round(pct)}% من البرنامج`}>
        <div className="flex gap-1">
          {PHASES.map((p) => {
            const span = p.weeks[1] - p.weeks[0] + 1;
            const doneW = Math.min(span, Math.max(0, w - p.weeks[0] + 1));
            return (
              <div key={p.id} className="flex-1">
                <div className="h-3 overflow-hidden rounded-full bg-blue-100">
                  <div className="journey-fill fill-grow h-full rounded-full" style={{ width: `${(doneW / span) * 100}%` }} />
                </div>
                <p className={cx('mt-1 text-center text-caption', phase?.id === p.id ? 'font-bold text-pink-ink' : 'text-muted')}>
                  {p.nameAr}
                </p>
              </div>
            );
          })}
        </div>
      </div>
      {phase && (
        <p className="mt-1 text-caption text-muted">
          {left === 0
            ? `آخر أسبوع في «${phase.nameAr}» — المرحلة الجاية قريب!`
            : `باقي ${left} ${left === 1 ? 'أسبوع' : 'أسابيع'} على نهاية «${phase.nameAr}»`}
        </p>
      )}
    </div>
  );
}

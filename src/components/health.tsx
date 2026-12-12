import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { deletePeriod, endPeriod, putPeriod, saveHabit, startPeriod, updateSettings } from '../db/repo';
import { db, type HabitLog } from '../db/schema';
import { CYCLE_DISCLAIMER, PHASE_INFO, SYMPTOMS, cycleStatus } from '../logic/cycle';
import { formatDayMonthAr } from '../logic/dates';
import { colors } from '../styles/tokens';
import { Icon } from './Icon';
import { DuoIcon } from './DuoIcon';
import { Ring } from './Ring';
import { useToast } from './Toast';
import { Button, Card, Chip, Num, cx } from './ui';

/* ───────────── Energy check-in ───────────── */

export const ENERGY = [
  { value: 'low', icon: 'sleep', tone: 'blue', label: 'تعبانة' },
  { value: 'ok', icon: 'smile', tone: 'sun', label: 'عادي' },
  { value: 'high', icon: 'bolt', tone: 'pink', label: 'نشيطة' },
] as const;

export function EnergyCheckin({ log, compact }: { log: HabitLog; compact?: boolean }) {
  return (
    <div>
      <p className={cx('flex items-center gap-2 font-semibold', compact ? 'mb-2' : 'mb-2 text-heading')}>
        {!compact && <DuoIcon name="battery" tone="mint" size={26} className="text-navy" />}
        كيف طاقتك اليوم؟
      </p>
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="كيف طاقتك اليوم؟">
        {ENERGY.map((e) => {
          const on = log.energy === e.value;
          return (
            <button
              key={e.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => void saveHabit({ ...log, energy: on ? undefined : e.value })}
              className={cx(
                'pressable flex min-h-tap-lg flex-col items-center justify-center rounded-xl border-2 py-2 font-semibold',
                on ? 'border-pink-ink bg-pink-100 text-pink-ink' : 'border-line bg-surface text-navy',
              )}
            >
              <DuoIcon name={e.icon} tone={e.tone} size={34} className={cx('text-navy', on && 'anim-pop')} />
              {e.label}
            </button>
          );
        })}
      </div>
      {log.energy === 'low' && (
        <p className="anim-cheer mt-2 rounded-lg bg-pink-100 p-3 text-navy">
          ولا يهمك 💗 «يوم خفيف» موجود لك، أو اكتفي بالمشي اليوم. المهم ما توقفين بالكامل.
        </p>
      )}
      {log.energy === 'high' && (
        <p className="anim-cheer mt-2 rounded-lg bg-success-bg p-3 text-success">يا سلام! يوم حلو تكسرين فيه الحديد 💪</p>
      )}
    </div>
  );
}

/* ───────────── Water glasses ───────────── */

export function WaterCups({ log }: { log: HabitLog }) {
  const cups = log.waterCups ?? (log.water ? 8 : 0);
  const set = (n: number) => void saveHabit({ ...log, waterCups: n, water: n >= 8 });
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <p className="flex items-center gap-2 font-semibold">
          <DuoIcon name="water" tone="blue" size={26} className="text-navy" />
          الموية
        </p>
        <p className="text-caption text-muted">
          <Num>{cups}</Num> من <Num>8</Num> أكواب (2 لتر)
        </p>
      </div>
      <div className="grid grid-cols-8 gap-1">
        {Array.from({ length: 8 }, (_, i) => {
          const full = i < cups;
          return (
            <button
              key={i}
              type="button"
              aria-label={`${i + 1} أكواب`}
              aria-pressed={full}
              onClick={() => set(full && i === cups - 1 ? i : i + 1)}
              className="pressable flex min-h-tap items-end justify-center rounded-lg"
            >
              <svg viewBox="0 0 24 32" className="h-10 w-7" aria-hidden="true">
                <path
                  d="M3 3 H21 L18.5 29 H5.5 Z"
                  style={{ fill: 'rgb(var(--c-surface))' }}
                  stroke={full ? colors.blue.ink : '#C9D2E0'}
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                {full && <path className="cup-fill" d="M4.3 12 H19.7 L18.5 29 H5.5 Z" fill={colors.blue[500]} opacity="0.85" />}
              </svg>
            </button>
          );
        })}
      </div>
      {cups >= 8 && <p className="anim-cheer mt-2 text-center font-semibold text-blue-ink">وصلتي 2 لتر! جسمك ممتن 💙</p>}
    </div>
  );
}

/* ───────────── Cycle (private, opt-in) ───────────── */

export function CycleCard({ today, enabled }: { today: string; enabled: boolean }) {
  const toast = useToast();
  const [pastDate, setPastDate] = useState('');
  const data = useLiveQuery(
    async () => ({ periods: await db.periods.toArray(), log: (await db.habits.get(today)) ?? { date: today } }),
    [today],
  );
  if (!enabled) {
    return (
      <Card className="hero-glow">
        <p className="flex items-center gap-2 text-heading">
          <DuoIcon name="flower" size={28} className="text-navy" />
          دورتي
        </p>
        <p className="mt-1 text-muted">
          تابعي دورتك بخصوصية تامة — كل شي يبقى في جوالك. التطبيق يخفف عليك التمرين في أيامها، وما يزيد الوزن فيها، ويذكرك ما تسوين فحص
          InBody وقتها.
        </p>
        <Button className="mt-3" icon="heart" onClick={() => void updateSettings({ cycleTracking: true })}>
          فعّلي متابعة الدورة
        </Button>
      </Card>
    );
  }
  if (!data) return null;
  const st = cycleStatus(data.periods, today);
  const info = st.phase ? PHASE_INFO[st.phase] : null;
  const recent = [...data.periods].sort((a, b) => b.start.localeCompare(a.start)).slice(0, 4);
  const toggleSymptom = (s: string) => {
    const cur = new Set(data.log.symptoms ?? []);
    if (cur.has(s)) cur.delete(s);
    else cur.add(s);
    void saveHabit({ ...data.log, symptoms: [...cur] });
  };

  return (
    <Card className="hero-glow">
      <div className="flex items-start gap-3">
        <Ring
          value={st.day ? Math.min(1, st.day / st.cycleLength) : 0}
          size={92}
          stroke={9}
          color={colors.pink.ink}
          track="rgb(var(--c-pink-100))"
          label={st.day ? `اليوم ${st.day} من الدورة` : 'ما فيه بيانات'}
        >
          <DuoIcon name={info?.icon ?? 'flower'} size={34} className="text-navy" />
          {st.day && (
            <span className="text-caption text-muted">
              يوم <Num>{st.day}</Num>
            </span>
          )}
        </Ring>
        <div className="min-w-0 flex-1">
          <p className="text-heading">دورتي</p>
          {info ? (
            <p className="font-semibold text-pink-ink">{info.name}</p>
          ) : (
            <p className="text-muted">سجلي أول يوم من دورتك عشان نحسب.</p>
          )}
          {st.nextStart && !st.onPeriod && st.daysUntilNext !== null && (
            <p className="text-caption text-muted">
              الجاية تقريبًا بين {formatDayMonthAr(st.nextRange![0])} و{formatDayMonthAr(st.nextRange![1])} (بعد{' '}
              <Num>{st.daysUntilNext}</Num> {st.daysUntilNext === 1 ? 'يوم' : 'أيام'})
            </p>
          )}
          {st.daysLate > 0 && (
            <p className="text-caption text-muted" data-testid="cycle-late">
              عدّى الموعد المتوقع بـ <Num>{st.daysLate}</Num> {st.daysLate === 1 ? 'يوم' : 'أيام'}. هذا يصير كثير (النوم والتوتر والسفر
              يأثرون). إذا بدأت سجليها، وإذا تكرر أو قلقتي راجعي الطبيبة.
            </p>
          )}
        </div>
      </div>

      <div className="mt-3">
        {st.openPeriod ? (
          <Button
            variant="secondary"
            block
            icon="check"
            onClick={() => {
              void endPeriod(st.openPeriod!.id, today);
              toast({ message: 'سجلنا نهاية الدورة 🌷' });
            }}
          >
            خلصت الدورة اليوم
          </Button>
        ) : (
          <Button
            block
            icon="heart"
            onClick={() => {
              void startPeriod(today).then((p) =>
                toast({ message: 'سجلناها. خذيها بهدوء هالأيام 🌸', actionLabel: 'تراجعي', onAction: () => void deletePeriod(p.id) }),
              );
            }}
          >
            بدأت الدورة اليوم
          </Button>
        )}
      </div>

      {!st.openPeriod && (
        <details className="mt-2">
          <summary className="min-h-tap cursor-pointer py-2 text-caption font-semibold text-blue-ink">
            نسيتي تسجلين؟ سجليها بتاريخ سابق
          </summary>
          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="past-period">
              تاريخ أول يوم من الدورة
            </label>
            <input
              id="past-period"
              type="date"
              max={today}
              value={pastDate}
              onChange={(e) => setPastDate(e.target.value)}
              className="min-h-tap rounded-lg border-2 border-line bg-surface px-3"
            />
            <Button
              variant="secondary"
              disabled={!pastDate || pastDate > today}
              onClick={() => {
                void startPeriod(pastDate).then((p) => {
                  setPastDate('');
                  toast({ message: 'سجلناها بالتاريخ اللي اخترتيه 🌷', actionLabel: 'تراجعي', onAction: () => void deletePeriod(p.id) });
                });
              }}
            >
              سجّلي
            </Button>
          </div>
        </details>
      )}

      {info && (
        <div className="mt-3 space-y-2">
          <p className="rounded-lg bg-surface/80 p-3">
            <span className="font-semibold">التمرين: </span>
            {info.train}
          </p>
          <p className="rounded-lg bg-surface/80 p-3">
            <span className="font-semibold">دلّعي نفسك: </span>
            {info.care}
          </p>
        </div>
      )}

      {(st.onPeriod || st.phase === 'luteal') && (
        <div className="mt-3">
          <p className="mb-2 font-semibold">
            وش تحسين اليوم؟ <span className="text-caption font-normal text-muted">(اختياري)</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {SYMPTOMS.map((s) => (
              <Chip key={s} tone="pink" selected={(data.log.symptoms ?? []).includes(s)} onClick={() => toggleSymptom(s)}>
                {s}
              </Chip>
            ))}
          </div>
        </div>
      )}

      {recent.length > 0 && (
        <details className="mt-3">
          <summary className="min-h-tap cursor-pointer py-2 font-semibold text-blue-ink">السجل</summary>
          <ul className="divide-y divide-line">
            {recent.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 py-1">
                <span>
                  {formatDayMonthAr(p.start)}
                  {p.end ? ` ← ${formatDayMonthAr(p.end)}` : ' (مستمرة)'}
                </span>
                <button
                  type="button"
                  className="pressable min-h-tap min-w-tap rounded-full text-muted"
                  aria-label={`احذفي دورة ${formatDayMonthAr(p.start)}`}
                  onClick={() => {
                    void deletePeriod(p.id);
                    toast({ message: 'حذفناها', actionLabel: 'تراجعي', onAction: () => void putPeriod(p) });
                  }}
                >
                  <Icon name="trash" size={18} className="mx-auto" />
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className="mt-3 text-caption text-muted">{CYCLE_DISCLAIMER}</p>
    </Card>
  );
}

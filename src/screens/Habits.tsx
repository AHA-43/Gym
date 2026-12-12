import { useLiveQuery } from 'dexie-react-hooks';
import { NutritionCard } from '../components/Nutrition';
import { CycleCard, EnergyCheckin, WaterCups } from '../components/health';
import { ChallengeCard } from '../components/ChallengeCard';
import { Icon } from '../components/Icon';
import { DuoIcon, type DuoName, type DuoTone } from '../components/DuoIcon';
import { Stepper } from '../components/Stepper';
import { Screen } from '../components/TabBar';
import { Card, CheckRow, Num, SectionTitle, Skeleton, cx } from '../components/ui';
import { HABITS, type HabitKey } from '../data/guide';
import { WEEKDAYS_AR } from '../data/days';
import { saveHabit } from '../db/repo';
import { db, type HabitLog } from '../db/schema';
import { useProgram, useSettings, useToday } from '../hooks/useApp';
import { addDays, weekStartMonday, weekdayOf } from '../logic/dates';
import { stepsGoal } from '../logic/program';

const HABIT_ICON: Record<HabitKey, [DuoName, DuoTone]> = {
  training: ['dumbbell', 'pink'],
  protein: ['protein', 'sun'],
  steps: ['sneaker', 'mint'],
  water: ['water', 'blue'],
  sleep: ['sleep', 'blue'],
};

const BOOL_KEYS: Exclude<HabitKey, 'steps'>[] = ['training', 'protein', 'sleep'];

export default function Habits() {
  const today = useToday();
  const settings = useSettings();
  const prog = useProgram(settings, today);
  const weekStart = weekStartMonday(today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const data = useLiveQuery(async () => {
    const logs = await db.habits.where('date').between(days[0]!, days[6]!, true, true).toArray();
    const sessions = await db.sessions.where('date').between(days[0]!, days[6]!, true, true).toArray();
    const home = await db.homeSessions.where('date').between(days[0]!, days[6]!, true, true).toArray();
    const classes = await db.classes.where('date').between(days[0]!, days[6]!, true, true).toArray();
    return { logs, sessions, home, classes };
  }, [today]);
  if (!data || !settings || !prog)
    return (
      <Screen title="صحتي">
        <Skeleton className="h-64" />
      </Screen>
    );

  const goal = stepsGoal(prog.week, settings.stepsBase).goal;
  const map = new Map(data.logs.map((l) => [l.date, l]));
  const trainedOn = new Set([
    ...data.sessions.filter((s) => s.status === 'done').map((s) => s.date),
    ...data.home.map((s) => s.date),
    ...data.classes.map((c) => c.date),
  ]);
  const h: HabitLog = { ...(map.get(today) ?? { date: today }) };
  const value = (log: HabitLog | undefined, k: HabitKey, date: string): boolean =>
    k === 'steps'
      ? (log?.steps ?? 0) >= 8000
      : k === 'training'
        ? !!log?.training || trainedOn.has(date)
        : k === 'water'
          ? !!log?.water || (log?.waterCups ?? 0) >= 8
          : !!log?.[k];
  const set = (patch: Partial<HabitLog>) => void saveHabit({ ...h, ...patch });
  const doneToday = HABITS.filter((x) => value(h, x.key, today)).length;

  return (
    <Screen title="صحتي">
      <div className="mb-3">
        <ChallengeCard weekStart={weekStart} />
      </div>
      <Card>
        <EnergyCheckin log={h} />
      </Card>
      <Card className="mt-3">
        <WaterCups log={h} />
      </Card>
      <NutritionCard settings={settings} today={today} log={h} week={prog.week} nextDayId={prog.next.dayId} />
      <Card className="mt-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-heading">
            <DuoIcon name="checklist" size={26} className="text-navy" />
            اليوم
          </h2>
          <p className="text-muted">
            <Num>{doneToday}</Num> من <Num>{HABITS.length}</Num>
          </p>
        </div>
        <div className="mt-1">
          {BOOL_KEYS.map((k) => {
            const label = HABITS.find((x) => x.key === k)!.labelAr;
            const auto = k === 'training' && trainedOn.has(today);
            return (
              <CheckRow
                key={k}
                duo={HABIT_ICON[k][0]}
                tone={HABIT_ICON[k][1]}
                label={auto ? `${label} — سجلناه من تمرينك` : label}
                checked={value(h, k, today)}
                onChange={(v) => set({ [k]: v })}
              />
            );
          })}
        </div>
        <div className="mt-3 border-t border-line pt-3">
          <p className="mb-1 flex items-center gap-2 font-semibold">
            <DuoIcon name="sneaker" tone="mint" size={26} className="text-navy" />
            خطواتك
          </p>
          <Stepper
            label={`الخطوات — هدف هالأسبوع ${goal.toLocaleString('en-US')}`}
            value={h.steps ?? 0}
            onChange={(v) => set({ steps: Math.round(v) })}
            step={500}
            min={0}
            max={60000}
            size="md"
          />
        </div>
      </Card>

      {doneToday === HABITS.length ? (
        <div className="hero-glow anim-cheer mt-3 flex items-center gap-3 rounded-xl p-4 shadow-soft" role="status">
          <span className="medal inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white">
            <DuoIcon name="crown" tone="sun" size={28} />
          </span>
          <div>
            <p className="text-heading">يوم مثالي!</p>
            <p className="text-muted">كل عاداتك اليوم. هذا اللي يصنع الفرق.</p>
          </div>
        </div>
      ) : (
        doneToday > 0 && (
          <p className="mt-3 text-center text-muted">
            باقي <Num>{HABITS.length - doneToday}</Num> ويصير يومك مثالي
          </p>
        )
      )}

      <div className="mt-4">
        <CycleCard today={today} enabled={!!settings.cycleTracking} />
      </div>

      <SectionTitle duo="calendar" tone="blue">
        هالأسبوع
      </SectionTitle>
      <div
        className="snap-x-row overflow-x-auto rounded-xl bg-surface p-3 shadow-soft"
        tabIndex={0}
        role="region"
        aria-label="عاداتك هالأسبوع"
      >
        <table className="w-full border-separate border-spacing-y-1 text-center">
          <caption className="sr-only">عاداتك هالأسبوع</caption>
          <thead>
            <tr>
              <th scope="col" className="text-start text-caption font-semibold text-muted">
                العادة
              </th>
              {days.map((d) => (
                <th key={d} scope="col" className={cx('text-caption font-semibold', d === today ? 'text-pink-ink' : 'text-muted')}>
                  {WEEKDAYS_AR[weekdayOf(d)]!.replace('ال', '').slice(0, 3)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {HABITS.map((hb) => (
              <tr key={hb.key}>
                <th scope="row" className="whitespace-nowrap pe-2 text-start text-caption font-semibold">
                  <span className="inline-flex items-center gap-1">
                    <DuoIcon name={HABIT_ICON[hb.key][0]} tone={HABIT_ICON[hb.key][1]} size={18} className="text-navy" />
                    {hb.labelAr}
                  </span>
                </th>
                {days.map((d) => {
                  const on = value(map.get(d), hb.key, d);
                  const future = d > today;
                  return (
                    <td key={d}>
                      <span
                        className={cx(
                          'mx-auto inline-flex h-7 w-7 items-center justify-center rounded-full',
                          on ? 'bg-leaf text-white' : future ? 'border border-dashed border-line' : 'border-2 border-line',
                        )}
                        aria-label={on ? 'تم' : future ? 'لسه' : 'ما تسجل'}
                        role="img"
                      >
                        {on && <Icon name="check" size={16} />}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-center text-muted">فاتك يوم؟ عادي، نكمل اليوم. الاستمرار أهم من الكمال.</p>
    </Screen>
  );
}

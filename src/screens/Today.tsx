import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DayHeader, Duration, ExerciseList, useStartWorkout } from '../components/DayPreview';
import { Icon } from '../components/Icon';
import { DuoIcon, DuoTile } from '../components/DuoIcon';
import { AchievementTile, Journey, WeekStrip } from '../components/motivation';
import { Screen } from '../components/TabBar';
import { Badge, Button, Card, Num, Skeleton, T } from '../components/ui';
import { DAYS, SATURDAY_ARMS_FROM_WEEK, WEEKDAYS_AR } from '../data/days';
import { EIGHT_STEPS, TIPS } from '../data/guide';
import { INBODY_WEEKS } from '../data/inbody';
import { CARDIO_DAY } from '../data/program';
import type { DayId } from '../data/types';
import { deleteSession, getActiveSession, markDayDone, restoreSession, updateSettings } from '../db/repo';
import { db, type HabitLog, type Session } from '../db/schema';
import { EnergyCheckin } from '../components/health';
import { RemindersCard } from '../components/Reminders';
import { WeeklyRecap } from '../components/WeeklyRecap';
import { ChallengeCard } from '../components/ChallengeCard';
import { PHASE_INFO, cycleStatus, type Period } from '../logic/cycle';
import { useAchievements } from '../hooks/useAchievements';
import { useProgram, useSettings, useToday } from '../hooks/useApp';
import { DAILY_LINES, greeting, pick } from '../logic/achievements';
import { addDays, daysBetween, formatDayMonthAr, weekStartSunday, weekdayOf } from '../logic/dates';
import { dayIdForDate, programWeek, saturdayCardio, stepsGoal, weekLabelAr } from '../logic/program';
import { colors } from '../styles/tokens';
import { Ring } from '../components/Ring';
import { CountUp } from '../components/CountUp';
import { RevealText } from '../components/RevealText';
import { VacationCard } from '../components/Vacation';
import { GoalGradient } from '../components/GoalGradient';
import { PlanCard } from '../components/PlanCard';
import { MarkDaySheet } from '../components/MarkDaySheet';
import { useToast } from '../components/Toast';
import { PRAISE, pickFresh } from '../logic/praise';

interface TodayData {
  active: Session | undefined;
  recent: Session[];
  habit: HabitLog | undefined;
  yesterday: string;
  periods: Period[];
  homeToday: boolean;
}

export function Today() {
  const settings = useSettings();
  const today = useToday();
  const prog = useProgram(settings, today);
  const nav = useNavigate();

  const data = useLiveQuery(async () => {
    if (!settings) return null;
    const active = await getActiveSession();
    const yesterday = addDays(today, -1);
    const recent = await db.sessions.where('date').between(addDays(today, -7), today, true, true).toArray();
    const habit = await db.habits.get(today);
    const periods = await db.periods.toArray();
    const homeToday = (await db.homeSessions.where('date').equals(today).count()) > 0;
    return { active, recent, habit, yesterday, periods, homeToday };
  }, [settings, today]);

  if (!settings || !prog || !data) {
    return (
      <Screen>
        <Skeleton className="mt-6 h-6 w-1/2" />
        <Skeleton className="mt-4 h-72 w-full" />
      </Screen>
    );
  }
  return <TodayView settings={settings} today={today} prog={prog} data={data} onNav={nav} />;
}

function TodayView({
  settings,
  today,
  prog,
  data,
  onNav,
}: {
  settings: NonNullable<ReturnType<typeof useSettings>>;
  today: string;
  prog: NonNullable<ReturnType<typeof useProgram>>;
  data: TodayData;
  onNav: (to: string) => void;
}) {
  const start = useStartWorkout(settings, today, prog.week);
  const toast = useToast();
  const [markDate, setMarkDate] = useState<string | null>(null);
  const { status, week } = prog;
  const dayId = dayIdForDate(today);
  const doneToday = data.recent.find((s) => s.date === today && s.status === 'done');
  const wd = weekdayOf(today);
  const dateLine = `${WEEKDAYS_AR[wd]} ${formatDayMonthAr(today)}`;

  // Weekly consistency: sessions done in this program week out of 4 planned (A, B, C, D).
  const weekStart = addDays(settings.startDate, (Math.max(1, week) - 1) * 7);
  const doneThisWeek = new Set(
    data.recent.filter((s) => s.status === 'done' && s.date >= weekStart && daysBetween(weekStart, s.date) < 7).map((s) => s.dayId),
  ).size;
  const nextInBody = INBODY_WEEKS.find((w) => w >= Math.max(1, week));
  const ach = useAchievements(week);
  const latest = ach?.list.filter((x) => x.unlocked).at(-1);
  const nextGoal = ach?.list.filter((x) => !x.unlocked).sort((a, b) => b.current / b.target - a.current / a.target)[0];
  const calStart = weekStartSunday(today);
  const doneDates = new Set(data.recent.filter((s) => s.status === 'done').map((s) => s.date));
  // Past days (since the program started) she can tick by hand; a hand-made ✓ can be removed.
  const manualByDate = new Map(data.recent.filter((s) => s.manual && s.status === 'done').map((s) => [s.date, s]));
  const pickable = new Set(
    Array.from({ length: 7 }, (_, i) => addDays(calStart, i)).filter(
      (d) => d < today && d >= settings.startDate && (!doneDates.has(d) || manualByDate.has(d)),
    ),
  );
  const weekDone = new Set(data.recent.filter((s) => s.status === 'done' && s.date >= calStart).map((s) => s.dayId));
  const defaultFor = (date: string): DayId =>
    dayIdForDate(date) ?? (['A', 'B', 'C', 'D'] as const).find((d) => !weekDone.has(d)) ?? 'A';
  const markDay = async (date: string, id: DayId) => {
    setMarkDate(null);
    const s = await markDayDone({ date, dayId: id, week: programWeek(settings.startDate, date) });
    toast({
      message: `حطينا ✓ على ${WEEKDAYS_AR[weekdayOf(date)]}`,
      icon: 'check',
      actionLabel: 'تراجعي',
      onAction: () => void deleteSession(s.id),
    });
  };
  const unmarkDay = async (date: string) => {
    setMarkDate(null);
    const s = manualByDate.get(date);
    if (!s) return;
    const snap = await deleteSession(s.id);
    toast({ message: 'شلنا العلامة', actionLabel: 'تراجعي', onAction: () => snap && void restoreSession(snap) });
  };
  const dayNum = daysBetween('2026-01-01', today);
  const cyc = cycleStatus(data.periods, today);
  const lowDay = data.habit?.energy === 'low' || (!!settings.cycleTracking && cyc.onPeriod);

  // Missed workout: on a rest day, offer yesterday's training if nothing was done yesterday.
  const yDay = dayIdForDate(data.yesterday);
  const missed: DayId | null =
    !dayId && yDay && yDay !== 'D' && status.kind === 'active' && !data.recent.some((s) => s.date === data.yesterday) && !doneToday
      ? yDay
      : null;

  if (settings.pause) {
    return (
      <Screen>
        <header className="mb-4 mt-4">
          <p className="text-caption font-semibold text-muted">{dateLine}</p>
          <h1 className="text-title">
            <RevealText text={greeting(new Date().getHours(), settings.name?.trim() || undefined)} />
          </h1>
        </header>
        <VacationCard settings={settings} today={today} />
      </Screen>
    );
  }

  return (
    <Screen>
      <header className="mb-4 mt-4">
        <p className="text-caption font-semibold text-muted">{dateLine}</p>
        <h1 className="text-title">
          <RevealText text={greeting(new Date().getHours(), settings.name?.trim() || undefined)} /> 👋
        </h1>
        <p className="mt-0.5 text-muted">{pick(DAILY_LINES, dayNum)}</p>
        <p className="mt-2">
          <Badge tone="blue" icon="star">
            {weekLabelAr(status)}
          </Badge>
        </p>
      </header>

      {settings.cycleTracking && cyc.phase && (
        <button
          type="button"
          onClick={() => onNav('/habits')}
          className="pressable mb-3 flex w-full items-center gap-3 rounded-xl bg-pink-100 p-3 text-start"
        >
          <DuoTile name={PHASE_INFO[cyc.phase].icon} tone="pink" size="sm" />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-pink-ink">{PHASE_INFO[cyc.phase].name}</span>
            <span className="block text-caption text-navy">{cyc.onPeriod ? 'خذيها بهدوء — «يوم خفيف» موجود، والوزن ما يزيد هالأيام.' : PHASE_INFO[cyc.phase].train}</span>
          </span>
          <Icon name="next" size={18} className="shrink-0 text-pink-ink" />
        </button>
      )}

      {status.kind !== 'not-started' && !doneToday && !data.active && (
        <Card className="mb-3">
          <EnergyCheckin log={data.habit ?? { date: today }} compact />
        </Card>
      )}

      {data.active ? (
        <Card className="border-2 border-pink-400">
          <p className="flex items-center gap-2 font-semibold text-pink-ink">
            <Icon name="later" size={20} /> عندك تمرين ما خلص
          </p>
          <h2 className="mt-1 text-heading">{DAYS[data.active.dayId].nameAr}</h2>
          <Button size="lg" block className="mt-3" iconEnd="next" onClick={() => onNav('/workout')}>
            نكمل من وين وقفتي؟
          </Button>
        </Card>
      ) : status.kind === 'not-started' ? (
        <NotStarted startDate={settings.startDate} today={today} />
      ) : status.kind === 'finished' ? (
        <Card>
          <h2 className="text-title">خلصتي البرنامج! 🎉</h2>
          <p className="mt-1 text-muted">12 أسبوع وأسبوع خفيف. فخورين فيك. تقدرين تبدين دورة جديدة وسجلك يبقى.</p>
          <Button size="lg" block className="mt-3" onClick={() => onNav('/more/settings')}>
            ابدئي دورة جديدة
          </Button>
        </Card>
      ) : doneToday ? (
        <Card className="text-center">
          <span className="gradient-tile anim-pop mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full text-navy">
            <DuoIcon name="medal" tone="sun" size={36} />
          </span>
          <h2 className="mt-2 text-title" data-testid="done-today">
            {doneToday.praise ?? pickFresh(PRAISE, [], doneToday.startedAt / 1000)} خلصتي تمرين اليوم
          </h2>
          {doneToday.gift && <p className="mt-1 font-semibold text-pink-ink">عندك هدية مني 🎁</p>}
          <p className="text-muted">ارتاحي، واشربي موية، وكلي بروتين.</p>
          <Button variant="secondary" className="mt-3" onClick={() => onNav(`/summary/${doneToday.id}`)}>
            شوفي الملخص
          </Button>
        </Card>
      ) : dayId && dayId !== 'D' ? (
        <TrainingHero dayId={dayId} week={week} suggestLight={lowDay} onStart={(l) => void start(dayId, l)} />
      ) : dayId === 'D' ? (
        <CardioHero week={week} arms={settings.saturdayArms} onStart={() => void start('D')} />
      ) : (
        <RestDay week={week} steps={data.habit?.steps ?? 0} stepsBase={settings.stepsBase} today={today} missed={missed} onMissed={(d) => void start(d)} onNav={onNav} />
      )}

      {(wd === 5 || wd === 6) && (
        <div className="mt-4">
          <WeeklyRecap weekStart={calStart} title="ملخص أسبوعك" />
        </div>
      )}
      {wd === 0 && status.kind !== 'not-started' && week > 1 && (
        <div className="mt-4">
          <WeeklyRecap weekStart={addDays(calStart, -7)} title="أسبوعك اللي فات" />
        </div>
      )}

      {status.kind !== 'not-started' && !data.active && (
        <button
          type="button"
          onClick={() => onNav('/home-workout')}
          className="pressable mt-3 flex w-full items-center gap-3 rounded-xl bg-surface p-3 text-start shadow-soft"
        >
          <DuoTile name="palm" tone="sun" size="sm" />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{data.homeToday ? 'خلصتي تمرين البيت اليوم' : 'ما تقدرين تروحين النادي؟'}</span>
            <span className="block text-caption text-muted">{data.homeToday ? 'تقدرين تسوين واحد ثاني لو بغيتي' : 'تمرين بيت خفيف بدون أجهزة، ما يضيع عليك عادتك'}</span>
          </span>
          <Icon name="next" size={18} className="shrink-0 text-muted" />
        </button>
      )}

      {/* This week at a glance */}
      <Card className="mt-4">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h2 className="flex items-center gap-2 text-heading">
            <DuoIcon name="calendar" tone="blue" size={26} className="text-navy" />
            هالأسبوع
          </h2>
          <p className="text-caption font-semibold text-muted">
            <Num>{doneThisWeek}</Num> من <Num>4</Num> ·{' '}
            {doneThisWeek === 0 ? 'عادي، نبدأ اليوم' : doneThisWeek >= 4 ? 'أسبوع كامل! 🎉' : 'كل حصة تفرق'}
          </p>
        </div>
        <WeekStrip weekStart={calStart} today={today} doneDates={doneDates} pickable={pickable} onPick={setMarkDate} />
        <MarkDaySheet
          date={markDate}
          existing={!!markDate && manualByDate.has(markDate)}
          defaultDay={markDate ? defaultFor(markDate) : 'A'}
          onClose={() => setMarkDate(null)}
          onMark={(id) => markDate && void markDay(markDate, id)}
          onRemove={() => markDate && void unmarkDay(markDate)}
        />
      </Card>

      {status.kind !== 'not-started' && ach && <GoalGradient list={ach.list} onOpen={() => onNav('/progress?tab=badges')} />}
      {status.kind !== 'not-started' && <PlanCard settings={settings} />}

      {status.kind !== 'not-started' && (
        <div className="mt-3">
          <ChallengeCard weekStart={calStart} />
        </div>
      )}

      {!settings.reminder?.enabled && !settings.reminderPromptDismissed && (
        <div className="mt-3">
          <RemindersCard settings={settings} compact onDismiss={() => void updateSettings({ reminderPromptDismissed: true })} />
        </div>
      )}

      {(status.kind === 'active' || status.kind === 'light-week') && (
        <Card className="mt-3">
          <Journey week={week} />
        </Card>
      )}

      <div className="mt-3 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNav('/progress?tab=badges')}
          className="pressable flex flex-col items-center gap-1 rounded-xl bg-surface p-3 text-center shadow-soft"
        >
          {latest ? (
            <>
              <span className="medal inline-flex h-12 w-12 items-center justify-center rounded-full text-white">
                <DuoIcon name="trophy" tone="sun" size={28} />
              </span>
              <p className="font-semibold">{latest.a.title}</p>
              <p className="text-caption text-muted">
                إنجازاتك: <Num>{ach?.unlocked.length ?? 0}</Num> من <Num>{ach?.list.length ?? 0}</Num>
              </p>
            </>
          ) : (
            nextGoal && (
              <div className="w-full">
                <AchievementTile a={nextGoal.a} unlocked={false} current={nextGoal.current} target={nextGoal.target} />
              </div>
            )
          )}
        </button>
        <button type="button" onClick={() => onNav('/progress?tab=body')} className="pressable rounded-xl bg-surface p-4 text-start shadow-soft">
          <DuoTile name="scale" tone="blue" size="sm" />
          <p className="mt-1 font-semibold">فحص InBody</p>
          <p className="text-caption text-muted">
            {nextInBody ? (
              <>
                الجاي: أسبوع <Num>{nextInBody}</Num>
                {nextInBody === Math.max(1, week) && <Badge tone="pink" className="ms-1">هالأسبوع</Badge>}
              </>
            ) : (
              'خلصت فحوصات البرنامج'
            )}
          </p>
          {wd === 0 && <p className="mt-1 text-caption font-semibold text-pink-ink">اليوم الأحد: قيسي الخصر</p>}
        </button>
      </div>
    </Screen>
  );
}

function NotStarted({ startDate, today }: { startDate: string; today: string }) {
  const wd = weekdayOf(startDate);
  return (
    <Card>
      <h2 className="text-heading">
        البرنامج يبدأ {WEEKDAYS_AR[wd]} {formatDayMonthAr(startDate)}
      </h2>
      <p className="mt-1 text-muted">جهّزي ملابسك وقارورة موية. وأول أسبوع اطلبي من مدربة النادي توريك الأجهزة.</p>
      <Button variant="secondary" className="mt-3" onClick={() => void updateSettings({ startDate: today })}>
        أبي أبدأ من اليوم
      </Button>
      <div className="mt-4 border-t border-line pt-3">
        <p className="mb-1 font-semibold">أول يوم: {DAYS.A.nameAr}</p>
        <ExerciseList dayId="A" week={1} />
      </div>
    </Card>
  );
}

function TrainingHero({ dayId, week, onStart, suggestLight }: { dayId: DayId; week: number; onStart: (light: boolean) => void; suggestLight?: boolean }) {
  const day = DAYS[dayId];
  return (
    <Card className="p-0">
      <div className="hero-glow rounded-t-xl p-4">
        <DayHeader dayId={dayId} />
        <div className="mt-2">
          <Duration dayId={dayId} week={week} />
        </div>
      </div>
      <div className="px-4">
        <ExerciseList dayId={dayId} week={week} />
        {day.postCardio && (
          <p className="flex items-center gap-2 border-t border-line py-2 text-muted">
            <DuoIcon name="run" tone="mint" size={22} className="text-navy" />
            وبعدها كارديو: {day.postCardio.nameAr} <Num>{day.postCardio.minutes}</Num> د
          </p>
        )}
      </div>
      <div className="p-4 pt-1">
        {suggestLight ? (
          <>
            <Button size="lg" block icon="feather" onClick={() => onStart(true)}>
              ابدئي يوم خفيف 🌸
            </Button>
            <Button variant="ghost" block className="mt-1" iconEnd="next" onClick={() => onStart(false)}>
              لا، التمرين العادي
            </Button>
          </>
        ) : (
          <>
            <Button size="lg" block iconEnd="next" onClick={() => onStart(false)}>
              ابدئي التمرين 💪
            </Button>
            <Button variant="ghost" block className="mt-1" icon="feather" onClick={() => onStart(true)}>
              يوم خفيف اليوم
            </Button>
          </>
        )}
      </div>
    </Card>
  );
}

function CardioHero({ week, arms, onStart }: { week: number; arms: boolean; onStart: () => void }) {
  const plan = saturdayCardio(Math.max(1, week));
  const armsAvailable = week >= SATURDAY_ARMS_FROM_WEEK && week <= 12;
  return (
    <Card className="p-0">
      <div className="hero-glow rounded-t-xl p-4">
        <DayHeader dayId="D" />
        <p className="mt-2 text-muted">
          <T>{CARDIO_DAY.why}</T>
        </p>
      </div>
      <div className="space-y-3 p-4">
        <p className="text-heading">
          اليوم: <Num>{plan.minutesAr}</Num> دقيقة {plan.intervalsAllowed ? 'أو متقطع' : 'متوسطة'}
        </p>
        {week <= 4 ? (
          <p className="text-muted">
            <T>{`${CARDIO_DAY.early.parts.map((p) => `${p.nameAr} ${p.minutes} د`).join(' + ')} — ${CARDIO_DAY.early.intensity}`}</T>
          </p>
        ) : (
          <p className="text-muted">
            <T>{CARDIO_DAY.later.intervals.body}</T>
          </p>
        )}
        <p className="text-muted">
          <T>{CARDIO_DAY.abs.title}</T>
        </p>
        {armsAvailable && (
          <button
            type="button"
            role="switch"
            aria-checked={arms}
            onClick={() => void updateSettings({ saturdayArms: !arms })}
            className="pressable flex min-h-tap w-full items-center gap-3 rounded-lg bg-bg p-3 text-start"
          >
            <span className="flex-1">
              <span className="block font-semibold">ذراع قبل الكارديو (اختياري)</span>
              <span className="block text-caption text-muted">لو حسيتي عضلك تعبان بكرة الأحد، خففي أو اكتفي بالكارديو.</span>
            </span>
            <Badge tone={arms ? 'success' : 'neutral'} icon={arms ? 'check' : undefined}>
              {arms ? 'مضاف' : 'مو مضاف'}
            </Badge>
          </button>
        )}
        <Button size="lg" block iconEnd="next" onClick={onStart}>
          ابدئي الكارديو
        </Button>
      </div>
    </Card>
  );
}

function RestDay({
  week,
  steps,
  stepsBase,
  today,
  missed,
  onMissed,
  onNav,
}: {
  week: number;
  steps: number;
  stepsBase: number;
  today: string;
  missed: DayId | null;
  onMissed: (d: DayId) => void;
  onNav: (to: string) => void;
}) {
  const goal = stepsGoal(week, stepsBase).goal;
  const tips = [...EIGHT_STEPS, ...TIPS.slice(0, 6)];
  const tip = tips[Math.abs(daysBetween('2026-01-01', today)) % tips.length]!;
  return (
    <>
      <Card>
        <p className="flex items-center gap-2 font-semibold text-pink-ink">
          <DuoIcon name="sneaker" tone="mint" size={26} className="text-navy" />
          يوم راحة + مشي
        </p>
        <div className="mt-2 flex items-center gap-4">
          <Ring value={steps / goal} size={120} stroke={12} color={colors.blue.ink} label={`${steps} من ${goal} خطوة`}>
            <span className="num text-heading font-bold"><CountUp value={steps} group /></span>
            <span className="text-caption text-muted">
              من <Num>{goal.toLocaleString('en-US')}</Num>
            </span>
          </Ring>
          <div className="min-w-0 flex-1">
            <p className="text-heading">هدف خطواتك</p>
            <p className="text-muted">
              <T>أسهل طريقة: مشي 10–15 د بعد الغدا والعشا.</T>
            </p>
            <Button variant="secondary" className="mt-2" icon="steps" onClick={() => onNav('/habits')}>
              سجّلي خطواتك
            </Button>
          </div>
        </div>
      </Card>
      {missed && (
        <Card className="mt-3">
          <p className="font-semibold">فاتك تمرين {DAYS[missed].weekdayAr}؟</p>
          <p className="text-muted">عادي، تقدرين تسوينه اليوم — {DAYS[missed].nameAr}.</p>
          <Button variant="secondary" className="mt-2" iconEnd="next" onClick={() => onMissed(missed)}>
            سويه اليوم
          </Button>
        </Card>
      )}
      <Card className="mt-3">
        <p className="flex items-center gap-2 text-caption font-semibold text-blue-ink">
          <DuoIcon name="sparkle" tone="sun" size={22} className="text-navy" /> نصيحة اليوم
        </p>
        <p className="mt-1 font-semibold">{tip.title}</p>
        <p className="text-muted">
          <T>{tip.body}</T>
        </p>
      </Card>
    </>
  );
}

import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DayHeader, Duration, ExerciseList, useStartWorkout } from '../components/DayPreview';
import { Icon } from '../components/Icon';
import { DuoIcon, DuoTile } from '../components/DuoIcon';
import { AchievementTile, Journey, SessionStrip } from '../components/motivation';
import { Screen } from '../components/TabBar';
import { Badge, Button, Callout, Card, Disclosure, Num, Skeleton, T } from '../components/ui';
import { DAYS, SATURDAY_ARMS_FROM_WEEK, WEEKDAYS_AR } from '../data/days';
import { INBODY_WEEKS } from '../data/inbody';
import { CARDIO_DAY } from '../data/program';
import type { DayId } from '../data/types';
import { deletePilatesClass, deleteSession, getActiveSession, markDayDone, savePilatesClass, updateSettings } from '../db/repo';
import { PilatesSheet, type PilatesInput } from '../components/PilatesSheet';
import { KIND_AR, classesThisWeek, pilatesTip } from '../logic/pilates';
import { exportAll, shareOrDownload } from '../db/backup';
import { backupAgeDays } from '../db/storageHealth';
import { db, type HabitLog, type PilatesClass, type Session } from '../db/schema';
import { EnergyCheckin } from '../components/health';
import { RemindersCard } from '../components/Reminders';
import { WeeklyRecap } from '../components/WeeklyRecap';
import { ChallengeCard } from '../components/ChallengeCard';
import { PHASE_INFO, cycleStatus, type Period } from '../logic/cycle';
import { colors } from '../styles/tokens';
import { Ring } from '../components/Ring';
import { CountUp } from '../components/CountUp';
import { EIGHT_STEPS, TIPS } from '../data/guide';
import { useAchievements } from '../hooks/useAchievements';
import { useProgram, useSettings, useToday } from '../hooks/useApp';
import { DAILY_LINES, greeting, pick } from '../logic/achievements';
import { addDays, daysBetween, formatDayMonthAr, weekStartMonday, weekdayOf } from '../logic/dates';
import { SESSIONS_PER_WEEK, nextSession, saturdayCardio, stepsGoal, weekLabelAr } from '../logic/program';
import { RevealText } from '../components/RevealText';
import { VacationCard } from '../components/Vacation';
import { GoalGradient } from '../components/GoalGradient';
import { PlanCard } from '../components/PlanCard';
import { MarkDaySheet, type MarkWhen } from '../components/MarkDaySheet';
import { useToast } from '../components/Toast';
import { PRAISE, pickFresh } from '../logic/praise';
import { pickInsight, type Insight } from '../logic/insights';
import type { Rec } from '../logic/adaptiveEngine';
import { readiness, type Readiness } from '../logic/readinessEngine';
import { applyRec, computeRecs, snoozeRec, ignoreRec, loadEngineData, type EngineData } from '../db/engine';
import { BriefCard } from '../components/Analytics';
import { EmergencySheet } from '../components/EmergencySheet';
import { SmartRecs } from '../components/SmartRecs';

interface TodayData {
  active: Session | undefined;
  recent: Session[];
  habit: HabitLog | undefined;
  yesterday: string;
  periods: Period[];
  homeToday: boolean;
  insight: Insight | null;
  recs: Rec[];
  engine: EngineData | null;
  ready: Readiness | null;
  classes: PilatesClass[];
}

const QUICK_LOG =
  'pressable mt-2 flex min-h-tap w-full items-center justify-center gap-2 rounded-lg border border-pink-400/30 bg-bg px-3 text-caption font-semibold text-pink-ink';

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
    const classes = await db.classes.where('date').between(addDays(today, -7), today, true, true).toArray();
    const done = await db.sessions.where('status').equals('done').toArray();
    const energies = (await db.habits.orderBy('date').reverse().limit(5).toArray()).flatMap((h) => (h.energy ? [h.energy] : []));
    const insight = pickInsight({
      today,
      doneDates: done.map((x) => x.date),
      trainedHours: done.filter((x) => !x.manual).map((x) => new Date(x.startedAt).getHours()),
      energies,
      reminderHour: settings.reminder?.enabled ? settings.reminder.hour : undefined,
    });
    const engine = await loadEngineData();
    const recs = engine && prog ? computeRecs(engine, { today, nowMs: Date.now(), week: prog.week, nextDayId: prog.next.dayId }) : [];
    const ready = engine
      ? readiness({
          today,
          habits: engine.habits,
          sessionDates: done.filter((x) => !x.manual).map((x) => x.date),
          pain7: (engine.painEvents ?? []).filter((e) => Date.now() - e.timestamp <= 7 * 86_400_000).length,
        })
      : null;
    return { active, recent, habit, yesterday, periods, homeToday, insight, recs, engine, ready, classes };
  }, [settings, today, prog?.week, prog?.next.dayId, prog?.done]);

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
  const [markOpen, setMarkOpen] = useState(false);
  const [pilatesOpen, setPilatesOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const { status, week } = prog;
  const dayId = prog.next.dayId;
  const doneToday = data.recent.find((s) => s.date === today && s.status === 'done');
  const wd = weekdayOf(today);
  const dateLine = `${WEEKDAYS_AR[wd]} ${formatDayMonthAr(today)}`;

  // Weekly consistency: sessions finished in this program week (counted in order, not by weekday).
  const doneThisWeek = prog.done % SESSIONS_PER_WEEK;
  const calStart = weekStartMonday(today);
  const nextInBody = INBODY_WEEKS.find((w) => w >= Math.max(1, week));
  const ach = useAchievements(week);
  const latest = ach?.list.filter((x) => x.unlocked).at(-1);
  const nextGoal = ach?.list.filter((x) => !x.unlocked).sort((a, b) => b.current / b.target - a.current / a.target)[0];
  // «رحتي النادي وما سجلتي؟»: counts as her next session in order, on the day she picks.
  const logPilates = async (i: PilatesInput) => {
    setPilatesOpen(false);
    const date = addDays(today, i.when === 'today' ? 0 : i.when === 'yesterday' ? -1 : -2);
    const { row, hadTraining } = await savePilatesClass({ date, kind: i.kind, minutes: i.minutes, feel: i.feel, sore: i.sore });
    toast({
      message: `سجلنا كلاس ${KIND_AR[i.kind]} ✓`,
      icon: 'check',
      actionLabel: 'تراجعي',
      onAction: () => void deletePilatesClass(row.id, !hadTraining),
    });
  };
  const pilatesNote = pilatesTip(data.classes, today);
  const weekClasses = classesThisWeek(data.classes, today);
  const markDay = async (when: MarkWhen, count = 1) => {
    setMarkOpen(false);
    const last = addDays(today, when === 'today' ? 0 : when === 'yesterday' ? -1 : -2);
    const made: string[] = [];
    let first = nextSession(prog.done);
    // Several sessions at once (e.g. after losing the data): oldest first, one day apart, in program order.
    for (let k = 0; k < count; k++) {
      const n = nextSession(prog.done + k);
      if (k === 0) first = n;
      const s = await markDayDone({ date: addDays(last, -(count - 1 - k)), dayId: n.dayId, week: n.week });
      made.push(s.id);
    }
    toast({
      message:
        count > 1
          ? `حسبنا ${count} تمارين ✓`
          : `حسبناه ${first.ordinalAr === 'الأول' ? 'يوم التمرين الأول' : `يوم التمرين ${first.ordinalAr}`} ✓`,
      icon: 'check',
      actionLabel: 'تراجعي',
      onAction: () => void Promise.all(made.map((id) => deleteSession(id))),
    });
  };
  const dayNum = daysBetween('2026-01-01', today);
  const cyc = cycleStatus(data.periods, today);
  const lowDay = data.habit?.energy === 'low' || (!!settings.cycleTracking && cyc.onPeriod);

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
      <header className="mb-4 mt-4 flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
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
        </div>
        <div className="shrink-0 text-center" data-testid="week-ring">
          <Ring value={doneThisWeek / SESSIONS_PER_WEEK} size={72} stroke={8} label={`أنجزتي ${doneThisWeek} من 4 حصص هالأسبوع`}>
            <span className="num text-heading font-bold">{doneThisWeek}/4</span>
          </Ring>
          <p className="mt-0.5 text-caption font-semibold text-muted">هالأسبوع</p>
        </div>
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
            <span className="block text-caption text-navy">
              {cyc.onPeriod ? 'خذيها بهدوء — «يوم خفيف» موجود، والوزن ما يزيد هالأيام.' : PHASE_INFO[cyc.phase].train}
            </span>
          </span>
          <Icon name="next" size={18} className="shrink-0 text-pink-ink" />
        </button>
      )}

      {!doneToday && !data.active && (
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
      ) : status.kind === 'finished' ? (
        <Card>
          <h2 className="text-title">خلصتي البرنامج! 🎉</h2>
          <p className="mt-1 text-muted">12 أسبوع وأسبوع خفيف. فخورين فيك. سجلك كله باقي عندك.</p>
          <p className="mt-2 text-muted" data-testid="eop-options">
            الخطوة الجاية لك: شوفي رحلتك من البداية، وخذي نسخة احتياطية تحفظ كل شي، وأي دورة جديدة نرتبها مع بعض لأنها تغيّر ترتيب البرنامج.
          </p>
          <Button size="lg" block className="mt-3" onClick={() => onNav('/progress')}>
            شوفي رحلتك
          </Button>
          <Button size="lg" variant="secondary" block className="mt-2" onClick={() => onNav('/more/settings')}>
            نسخة احتياطية وإعدادات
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
      ) : dayId !== 'D' ? (
        <>
          {data.ready?.level === 'low' && !lowDay && (
            <Callout as="p" className="mb-2 text-caption text-blue-ink" data-testid="readiness-note">
              {data.ready.reasons.join('، ')}. {data.ready.suggestionAr}
            </Callout>
          )}
          <TrainingHero
            dayId={dayId}
            week={week}
            suggestLight={lowDay || data.ready?.level === 'low'}
            onStart={(l) => void start(dayId, l)}
          />
        </>
      ) : (
        <CardioHero week={week} arms={settings.saturdayArms} onStart={() => void start('D')} />
      )}

      {(wd === 5 || wd === 6) && (
        <div className="mt-4">
          <WeeklyRecap weekStart={calStart} title="ملخص أسبوعك" />
        </div>
      )}
      {wd === 0 && week > 1 && (
        <div className="mt-4">
          <WeeklyRecap weekStart={addDays(calStart, -7)} title="أسبوعك اللي فات" />
        </div>
      )}

      {!data.active && (
        <button
          type="button"
          onClick={() => onNav('/home-workout')}
          className="pressable mt-3 flex w-full items-center gap-3 rounded-xl bg-surface p-3 text-start shadow-soft"
        >
          <DuoTile name="palm" tone="sun" size="sm" />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{data.homeToday ? 'خلصتي تمرين البيت اليوم' : 'ما تقدرين تروحين النادي؟'}</span>
            <span className="block text-caption text-muted">
              {data.homeToday ? 'تقدرين تسوين واحد ثاني لو بغيتي' : 'تمرين بيت خفيف بدون أجهزة، ما يضيع عليك عادتك'}
            </span>
          </span>
          <Icon name="next" size={18} className="shrink-0 text-muted" />
        </button>
      )}

      {settings.deloadWeek === week && (
        <Card className="mt-3 border-2 border-blue-ink">
          <p className="flex items-center gap-2 font-semibold text-blue-ink">
            <Icon name="feather" size={20} /> أسبوع تخفيف الحمل شغال
          </p>
          <p className="text-muted">الجولات أقل 40% هالأسبوع، ثبّتي الأوزان وخلي 3–4 تكرارات باقية. وبعدها يرجع الجدول لوحده.</p>
        </Card>
      )}

      {!data.active && !doneToday && (
        <SmartRecs
          recs={data.recs}
          onApply={(r) =>
            void applyRec(r, today).then((res) => {
              if (res.goto) onNav(res.goto);
              else toast({ message: res.message, icon: 'check' });
            })
          }
          onSnooze={(r) => void snoozeRec(r, today).then(() => toast({ message: 'نذكرك بعد 3 أيام' }))}
          onIgnore={(r) => void ignoreRec(r, today).then(() => toast({ message: 'تمام، ما نعرضها 14 يوم' }))}
        />
      )}

      {!data.active && !doneToday && (
        <div className="mt-2">
          <Button variant="ghost" icon="clock" onClick={() => setEmergencyOpen(true)}>
            ظرف طارئ؟ (سفر، وقت ضيق…)
          </Button>
        </div>
      )}
      <EmergencySheet
        open={emergencyOpen}
        onClose={() => setEmergencyOpen(false)}
        week={week}
        nextDayId={dayId}
        aiEnabled={!!settings.aiEnabled}
      />
      {data.engine && !data.active && prog.done >= 1 && <BriefCard data={data.engine} today={today} week={week} />}

      {data.insight && !data.active && !doneToday && (
        <Card className="mt-3">
          <p className="flex items-center gap-2 text-caption font-semibold text-blue-ink">
            <DuoIcon name="sparkle" tone="sun" size={22} className="text-navy" /> من متابعتي لك
          </p>
          <p className="mt-1 font-semibold">{data.insight.title}</p>
          <p className="text-muted">{data.insight.body}</p>
          {data.insight.action === 'light' && (
            <Button variant="secondary" className="mt-2" icon="feather" onClick={() => void start(dayId, true)}>
              ابدئي يوم خفيف
            </Button>
          )}
        </Card>
      )}

      {!data.active && (
        <div className="mt-4">
          <StepsAndTip week={week} steps={data.habit?.steps ?? 0} stepsBase={settings.stepsBase} today={today} onNav={onNav} />
        </div>
      )}

      {/* This week at a glance */}
      <Card className="mt-4">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h2 className="flex items-center gap-2 text-heading">
            <DuoIcon name="calendar" tone="blue" size={26} className="text-navy" />
            أسبوعك
          </h2>
          <p className="text-caption font-semibold text-muted">
            <Num>{doneThisWeek}</Num> من <Num>4</Num> · {doneThisWeek === 0 ? 'عادي، نبدأ اليوم' : 'كل حصة تفرق'}
          </p>
        </div>
        <SessionStrip doneInWeek={doneThisWeek} />
        {!data.active && (
          <button type="button" onClick={() => setMarkOpen(true)} className={QUICK_LOG}>
            <Icon name="plus" size={16} aria-hidden="true" />
            رحتي النادي وما سجلتي؟
          </button>
        )}
        <button type="button" onClick={() => setPilatesOpen(true)} className={QUICK_LOG} data-testid="log-pilates">
          <Icon name="plus" size={16} aria-hidden="true" />
          سوّيتي كلاس بيلاتيس؟
        </button>
        {weekClasses.length > 0 && (
          <p className="mt-2 text-center text-caption text-muted" data-testid="pilates-week">
            بيلاتيس هالأسبوع: <Num>{weekClasses.length}</Num> {weekClasses.length === 1 ? 'كلاس' : 'كلاسات'}
          </p>
        )}
        {weekClasses.length > 0 && (
          <ul className="mt-2 flex flex-wrap justify-center gap-2" data-testid="pilates-list">
            {weekClasses.map((c) => (
              <li key={c.id} className="flex items-center gap-1 rounded-full bg-bg ps-3 text-caption font-semibold">
                {KIND_AR[c.kind]}
                {c.minutes ? <span className="text-muted"> · {c.minutes} د</span> : null}
                <button
                  type="button"
                  aria-label={`حذف كلاس ${KIND_AR[c.kind]}`}
                  className="pressable flex min-h-tap min-w-[44px] items-center justify-center text-muted"
                  onClick={() => void deletePilatesClass(c.id, true)}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
        {pilatesNote && (
          <p className="mt-2 rounded-lg bg-blue-100 p-3 text-caption font-semibold text-blue-ink" data-testid="pilates-tip">
            {pilatesNote}
          </p>
        )}
        <PilatesSheet open={pilatesOpen} onClose={() => setPilatesOpen(false)} onSave={(c) => void logPilates(c)} />
        <MarkDaySheet open={markOpen} nextDay={prog.next.dayId} onClose={() => setMarkOpen(false)} onMark={(w, c) => void markDay(w, c)} />
      </Card>

      <div className="mt-3">
        <Disclosure
          title="أهدافك وإنجازاتك والمزيد"
          icon="trophy"
          defaultOpen={prog.done === 0}
          hint={`إنجازاتك ${ach?.unlocked.length ?? 0} من ${ach?.list.length ?? 0} · الحصة ${prog.done} من 52`}
        >
          {ach && <GoalGradient list={ach.list} onOpen={() => onNav('/progress?tab=badges')} />}
          {<PlanCard settings={settings} />}

          {
            <div className="mt-3">
              <ChallengeCard weekStart={calStart} />
            </div>
          }

          {prog.done >= 1 &&
            !settings.account &&
            (!settings.lastBackupAt || (backupAgeDays(settings.lastBackupAt) ?? 0) >= 7) &&
            (settings.backupNudgeUntil ?? '') <= today && (
              <Callout tone="pink" className="mt-3" role="note" data-testid="backup-nudge">
                <p className="font-bold text-pink-ink">احفظي بياناتك 💾</p>
                <p className="mt-1 text-navy">تمارينك محفوظة في جوالك بس. لو انحذف التطبيق أو تغيّر الجوال تضيع. نسخة وحدة بضغطة تحميك.</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button icon="lock" onClick={() => onNav('/more/settings')}>
                    سوّي حساب (الأفضل)
                  </Button>
                  <Button
                    variant="secondary"
                    icon="download"
                    onClick={() =>
                      void exportAll().then(async (f) => {
                        if (await shareOrDownload(f)) {
                          await updateSettings({ lastBackupAt: new Date().toISOString() });
                          toast({ message: 'تمام! احفظيها في «ملفات» أو iCloud', icon: 'check' });
                        }
                      })
                    }
                  >
                    خذي نسخة الحين
                  </Button>
                  <Button variant="ghost" onClick={() => void updateSettings({ backupNudgeUntil: addDays(today, 7) })}>
                    ذكّريني بعد أسبوع
                  </Button>
                </div>
              </Callout>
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
            <button
              type="button"
              onClick={() => onNav('/progress?tab=body')}
              className="pressable rounded-xl bg-surface p-4 text-start shadow-soft"
            >
              <DuoTile name="scale" tone="blue" size="sm" />
              <p className="mt-1 font-semibold">فحص InBody</p>
              <p className="text-caption text-muted">
                {nextInBody ? (
                  <>
                    الجاي: أسبوع <Num>{nextInBody}</Num>
                    {nextInBody === Math.max(1, week) && (
                      <Badge tone="pink" className="ms-1">
                        هالأسبوع
                      </Badge>
                    )}
                  </>
                ) : (
                  'خلصت فحوصات البرنامج'
                )}
              </p>
              {wd === 0 && <p className="mt-1 text-caption font-semibold text-pink-ink">اليوم الأحد: قيسي الخصر</p>}
            </button>
          </div>
        </Disclosure>
      </div>
    </Screen>
  );
}

function TrainingHero({
  dayId,
  week,
  onStart,
  suggestLight,
}: {
  dayId: DayId;
  week: number;
  onStart: (light: boolean) => void;
  suggestLight?: boolean;
}) {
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
            <Button size="lg" block iconEnd="next" className="cta-shine" onClick={() => onStart(false)}>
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
              <span className="block text-caption text-muted">لو حسيتي عضلك تعبان في تمرينك الجاي، خففي أو اكتفي بالكارديو.</span>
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

function StepsAndTip({
  week,
  steps,
  stepsBase,
  today,
  onNav,
}: {
  week: number;
  steps: number;
  stepsBase: number;
  today: string;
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
          مشيك اليوم
        </p>
        <div className="mt-2 flex items-center gap-4">
          <Ring value={steps / goal} size={120} stroke={12} color={colors.blue.ink} label={`${steps} من ${goal} خطوة`}>
            <span className="num text-heading font-bold">
              <CountUp value={steps} group />
            </span>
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

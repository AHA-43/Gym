import type { DayId } from '../data/types';
import { PRAISE, pickFresh } from '../logic/praise';
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DuoIcon, DuoTile } from '../components/DuoIcon';
import { Icon } from '../components/Icon';
import { ExerciseMedia } from '../components/ExerciseMedia';
import { PhotoCaption } from '../components/PhotoCaption';
import { Confetti } from '../components/motivation';
import { Ring } from '../components/Ring';
import { Stepper } from '../components/Stepper';
import { Screen } from '../components/TabBar';
import { useToast } from '../components/Toast';
import { Badge, Button, Card, IconButton, Num, ProgressDots, SwitchRow, T } from '../components/ui';
import { DAYS } from '../data/days';
import { HOME_EXERCISES, HOME_NOTES, HOME_WORKOUTS, type HomeExercise, type HomeWorkout as HomeWorkoutDef } from '../data/home';
import { deleteHomeSession, saveHomeSession } from '../db/repo';
import { db, uid, type HomeSession } from '../db/schema';
import { playCheer, playFanfare, playTimerEnd, unlockAudio } from '../hooks/feedback';
import { useNow, useProgram, useSettings, useToday } from '../hooks/useApp';
import { cycleStatus } from '../logic/cycle';
import { weekStartMonday } from '../logic/dates';
import { homeHint, homeMinutes, homePrescription, homeTotals, prefillReps, suggestedHomeWorkout, type HomeSetLog } from '../logic/home';
import { colors } from '../styles/tokens';

const DRAFT_KEY = 'khotati-home-draft';

interface Draft {
  date: string;
  workoutId: HomeWorkoutDef['id'];
  light: boolean;
  startedAt: number;
  idx: number;
  setIdx: number;
  logged: HomeSetLog[];
}

function loadDraft(today: string): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null') as Draft | null;
    return d && d.date === today && HOME_WORKOUTS.some((w) => w.id === d.workoutId) ? d : null;
  } catch {
    return null;
  }
}
function saveDraft(d: Draft | null): void {
  try {
    if (d) localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
    else localStorage.removeItem(DRAFT_KEY);
  } catch {
    /* ignore */
  }
}

const repsLabel = (lo: number, hi: number) => (lo === hi ? String(lo) : `${lo}–${hi}`);

export default function HomeWorkout() {
  const settings = useSettings();
  const today = useToday();
  const prog = useProgram(settings, today);
  const data = useLiveQuery(async () => {
    const habit = await db.habits.get(today);
    const periods = await db.periods.toArray();
    const history = await db.homeSessions.orderBy('date').reverse().limit(12).toArray();
    return { habit, periods, history };
  }, [today]);
  if (!settings || !prog || !data) return <Screen title="تمرين البيت" />;
  const onPeriod = !!settings.cycleTracking && cycleStatus(data.periods, today).onPeriod;
  return (
    <HomeFlow
      today={today}
      week={Math.max(1, prog.week)}
      nextDay={prog.next.dayId}
      sound={settings.sound}
      lowDay={data.habit?.energy === 'low' || onPeriod}
      history={data.history}
    />
  );
}

function HomeFlow({
  today,
  week,
  nextDay,
  sound,
  lowDay,
  history,
}: {
  today: string;
  week: number;
  nextDay: DayId;
  sound: boolean;
  lowDay: boolean;
  history: HomeSession[];
}) {
  const nav = useNavigate();
  const toast = useToast();
  const [draft, setDraft] = useState<Draft | null>(() => loadDraft(today));
  const [light, setLight] = useState(lowDay);
  const [summary, setSummary] = useState<HomeSession | null>(null);
  const suggested = suggestedHomeWorkout(nextDay);

  // Latest reps per exercise from earlier home sessions (pre-fill + progress hints).
  const lastReps = useMemo(() => {
    const m = new Map<string, number[]>();
    for (const s of history) {
      const by = new Map<string, number[]>();
      for (const l of s.sets) by.set(l.exerciseId, [...(by.get(l.exerciseId) ?? []), l.value]);
      for (const [id, v] of by) if (!m.has(id)) m.set(id, v);
    }
    return m;
  }, [history]);

  const update = (d: Draft | null) => {
    setDraft(d);
    saveDraft(d);
  };

  const start = (w: HomeWorkoutDef) => {
    unlockAudio();
    update({ date: today, workoutId: w.id, light, startedAt: Date.now(), idx: 0, setIdx: 0, logged: [] });
  };

  const finish = async (d: Draft) => {
    const rec: HomeSession = {
      id: uid(),
      date: today,
      workoutId: d.workoutId,
      week,
      light: d.light,
      startedAt: d.startedAt,
      finishedAt: Date.now(),
      sets: d.logged,
    };
    await saveHomeSession(rec);
    update(null);
    setSummary(rec);
    playFanfare(sound);
    toast({
      message: 'انحفظ تمرين البيت',
      actionLabel: 'تراجعي',
      onAction: () => {
        void deleteHomeSession(rec.id).then(() => {
          setSummary(null);
          update(d);
        });
      },
    });
  };

  if (summary) return <HomeSummary session={summary} onClose={() => nav('/')} />;

  if (draft) {
    const w = HOME_WORKOUTS.find((x) => x.id === draft.workoutId)!;
    return (
      <HomeRun
        key={draft.startedAt}
        workout={w}
        draft={draft}
        week={week}
        sound={sound}
        lastReps={lastReps}
        onChange={update}
        onFinish={(d) => void finish(d)}
        onExit={() => {
          nav('/');
          toast({ message: 'حفظنا مكانك — ارجعي لتمرين البيت متى ما بغيتي' });
        }}
      />
    );
  }

  const thisWeek = history.filter((h) => h.date >= weekStartMonday(today)).length;
  return (
    <Screen>
      <div className="mt-2 flex items-center gap-2">
        <IconButton icon="back" label="رجوع" onClick={() => nav(-1)} />
        <h1 className="flex items-center gap-2 text-title">
          <DuoIcon name="palm" tone="sun" size={30} className="text-navy" />
          تمرين البيت
        </h1>
      </div>
      <p className="mt-2 text-muted">{HOME_NOTES.intro}</p>
      <p className="mt-1 text-caption text-muted">{HOME_NOTES.gear}</p>
      {thisWeek > 0 && (
        <p className="mt-2">
          <Badge tone="success" icon="check">
            تمارين البيت هالأسبوع: <Num>{thisWeek}</Num>
          </Badge>
        </p>
      )}

      <Card className="mt-3 p-2">
        <SwitchRow
          duo="leaf"
          tone="mint"
          label="يوم خفيف"
          description={lowDay ? 'اقترحناه لك اليوم — جولة أقل لكل تمرين.' : 'جولة أقل لكل تمرين، لو تعبانة أو مستعجلة.'}
          checked={light}
          onChange={setLight}
        />
      </Card>

      <div className="mt-3 space-y-3">
        {[suggested, ...HOME_WORKOUTS.filter((w) => w.id !== suggested.id)].map((w) => (
          <Card key={w.id} className={w.id === suggested.id ? 'border-2 border-pink-400' : ''}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-heading">{w.nameAr}</h2>
                <p className="text-caption text-muted">{w.focusAr}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                {w.id === suggested.id && <Badge tone="pink">{`يناسب ${DAYS[nextDay].nameAr}`}</Badge>}
                <Badge tone="blue" icon="clock">
                  ~<Num>{homeMinutes(w, week, light)}</Num> د
                </Badge>
              </div>
            </div>
            <ul className="mt-2 divide-y divide-line">
              {w.exerciseIds.map((id) => {
                const ex = HOME_EXERCISES[id]!;
                const rx = homePrescription(ex, week, light);
                return (
                  <li key={id} className="flex items-center gap-3 py-2">
                    <ExerciseMedia id={ex.id} name={ex.illustration} className="h-12 w-[76px] shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{ex.nameAr}</p>
                      <p className="text-caption text-muted">
                        <Num>
                          {rx.sets} × {repsLabel(...rx.target)}
                        </Num>{' '}
                        {rx.unit === 'secs' ? 'ثانية' : ''} {rx.perSide ? 'لكل جهة' : ''}
                        {ex.equipment === 'chair' && ' · كرسي'}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
            <Button
              size="lg"
              block
              className="mt-3"
              variant={w.id === suggested.id ? 'primary' : 'secondary'}
              iconEnd="next"
              onClick={() => start(w)}
            >
              ابدئي {w.nameAr}
            </Button>
          </Card>
        ))}
      </div>
      <p className="mt-4 text-center text-caption text-muted">{HOME_NOTES.disclaimer}</p>
    </Screen>
  );
}

/* ───────────── Running a session ───────────── */

function HomeRun({
  workout,
  draft,
  week,
  sound,
  lastReps,
  onChange,
  onFinish,
  onExit,
}: {
  workout: HomeWorkoutDef;
  draft: Draft;
  week: number;
  sound: boolean;
  lastReps: Map<string, number[]>;
  onChange: (d: Draft | null) => void;
  onFinish: (d: Draft) => void;
  onExit: () => void;
}) {
  const ex = HOME_EXERCISES[workout.exerciseIds[draft.idx]!]!;
  const rx = homePrescription(ex, week, draft.light);
  const hint = homeHint(lastReps.get(ex.id), rx.target);
  const [value, setValue] = useState(() => (ex.mode === 'hold' ? rx.target[0] : prefillReps(lastReps.get(ex.id), rx.target)));
  const [restEnd, setRestEnd] = useState<number | null>(null);
  const [holdEnd, setHoldEnd] = useState<number | null>(null);
  const holdStart = useRef(0);
  const total = workout.exerciseIds.length;
  const isLastSet = draft.setIdx === rx.sets - 1;
  const isLastEx = draft.idx === total - 1;

  // New exercise → reset the pre-filled value.
  useEffect(() => {
    setValue(ex.mode === 'hold' ? rx.target[0] : prefillReps(lastReps.get(ex.id), rx.target));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ex.id]);

  const logSet = (v: number) => {
    playCheer(sound);
    const logged = [...draft.logged, { exerciseId: ex.id, setIndex: draft.setIdx, value: v }];
    if (isLastSet && isLastEx) {
      onFinish({ ...draft, logged });
      return;
    }
    const next: Draft = isLastSet ? { ...draft, logged, idx: draft.idx + 1, setIdx: 0 } : { ...draft, logged, setIdx: draft.setIdx + 1 };
    onChange(next);
    setHoldEnd(null);
    setRestEnd(Date.now() + rx.restSecs * 1000);
  };

  return (
    <main id="main" className="anim-screen safe-top mx-auto flex min-h-dvh max-w-xl flex-col px-4 pb-4">
      <div className="mt-2 flex items-center gap-2">
        <IconButton icon="close" label="خروج (نحفظ مكانك)" onClick={onExit} />
        <div className="min-w-0 flex-1">
          <p className="text-caption font-semibold text-muted">
            {workout.nameAr} · تمرين <Num>{draft.idx + 1}</Num> من <Num>{total}</Num>
          </p>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-pink-100" role="img" aria-label={`تمرين ${draft.idx + 1} من ${total}`}>
            <div
              className="journey-fill h-full rounded-full transition-all duration-slow"
              style={{ width: `${((draft.idx + draft.setIdx / rx.sets) / total) * 100}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mt-3 overflow-hidden rounded-xl bg-surface shadow-soft">
        <ExerciseMedia id={ex.id} name={ex.illustration} animate muscles className="w-full" title={`رسم توضيحي: ${ex.nameAr}`} />
      </div>
      <PhotoCaption id={ex.id} />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <h1 className="text-title">{ex.nameAr}</h1>
        {rx.perSide && <Badge tone="pink">لكل جهة</Badge>}
        {ex.equipment === 'chair' && <Badge tone="blue">كرسي</Badge>}
      </div>
      <p className="text-caption text-muted">
        {ex.nameEn} · {ex.muscles}
      </p>

      <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-blue-100 p-3">
        <p className="font-semibold text-blue-ink">
          الجولة <Num>{draft.setIdx + 1}</Num> من <Num>{rx.sets}</Num> · الهدف <Num>{repsLabel(...rx.target)}</Num>{' '}
          {ex.mode === 'hold' ? 'ثانية' : 'تكرار'}
        </p>
        <ProgressDots total={rx.sets} done={draft.setIdx} label={`الجولة ${draft.setIdx + 1} من ${rx.sets}`} />
      </div>
      {hint === 'progress' && (
        <p className="mt-2 rounded-lg bg-success-bg p-2 text-success">وصلتي أعلى عدد المرة اللي فاتت! جربي: {ex.harder}</p>
      )}
      {hint === 'first' && <p className="mt-2 text-caption text-muted">أول مرة؟ ابدئي بالعدد الأقل وركزي على الشكل الصح.</p>}

      <details className="mt-2 rounded-xl bg-surface p-3 shadow-soft" open={hint === 'first'}>
        <summary className="min-h-tap cursor-pointer font-semibold text-blue-ink">كيف أسويها؟</summary>
        <ol className="mt-1 list-decimal space-y-1 ps-5">
          {ex.steps.map((s) => (
            <li key={s}>
              <T>{s}</T>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-caption text-muted">أسهل: {ex.easier}</p>
        <p className="text-caption text-muted">أصعب: {ex.harder}</p>
      </details>
      <p className="mt-2 flex items-start gap-2 rounded-xl bg-pink-100 p-3 text-navy">
        <Icon name="alert" size={20} className="mt-0.5 shrink-0 text-pink-ink" />
        <span>
          <b>انتبهي: </b>
          {ex.caution}
        </span>
      </p>

      {ex.mode === 'reps' ? (
        <div className="mt-3">
          <Stepper label={rx.perSide ? 'التكرارات (لكل جهة)' : 'التكرارات'} value={value} onChange={setValue} step={1} min={1} max={60} />
        </div>
      ) : (
        <HoldTimer
          value={value}
          onChange={setValue}
          holdEnd={holdEnd}
          onStart={() => {
            unlockAudio();
            holdStart.current = Date.now();
            setHoldEnd(Date.now() + value * 1000);
          }}
          onStop={() => {
            const secs = Math.max(1, Math.round((Date.now() - holdStart.current) / 1000));
            logSet(Math.min(secs, value));
          }}
          onDone={() => {
            playTimerEnd(sound);
            logSet(value);
          }}
        />
      )}

      <div className="flex-1" />
      {ex.mode === 'reps' && (
        <div className="safe-bottom sticky bottom-0 -mx-4 mt-3 border-t border-line bg-bg/95 px-4 pt-3 backdrop-blur">
          <Button
            size="lg"
            block
            className="text-title"
            aria-label={`تم — سجّلي الجولة ${draft.setIdx + 1}: ${value} تكرار`}
            onClick={(e) => {
              const el = e.currentTarget;
              el.classList.remove('done-flash');
              void el.offsetWidth;
              el.classList.add('done-flash');
              logSet(value);
            }}
          >
            <Icon name="check" size={28} />
            تم
            <span className="text-body font-normal opacity-80">
              · الجولة <Num>{draft.setIdx + 1}</Num>
            </span>
          </Button>
        </div>
      )}

      {restEnd && (
        <HomeRest
          endsAt={restEnd}
          total={rx.restSecs}
          sound={sound}
          nextName={ex.nameAr}
          nextIsNewExercise={draft.setIdx === 0}
          onAdd={() => setRestEnd((r) => (r ? r + 15000 : r))}
          onClose={() => setRestEnd(null)}
        />
      )}
    </main>
  );
}

function HoldTimer({
  value,
  onChange,
  holdEnd,
  onStart,
  onStop,
  onDone,
}: {
  value: number;
  onChange: (v: number) => void;
  holdEnd: number | null;
  onStart: () => void;
  onStop: () => void;
  onDone: () => void;
}) {
  const now = useNow(200, holdEnd !== null);
  const left = holdEnd ? Math.min(value, Math.max(0, Math.ceil((holdEnd - now) / 1000))) : value;
  const fired = useRef(false);
  useEffect(() => {
    if (holdEnd && left === 0 && !fired.current) {
      fired.current = true;
      onDone();
    }
    if (!holdEnd) fired.current = false;
  }, [holdEnd, left, onDone]);
  return (
    <div className="mt-3 flex flex-col items-center gap-3">
      {holdEnd ? (
        <>
          <Ring timer value={value ? left / value : 0} size={168} stroke={14} color={colors.pink.ink} label={`باقي ${left} ثانية`}>
            <span className="num text-[3rem] font-bold leading-none">{left}</span>
            <span className="text-caption text-muted">ثانية</span>
          </Ring>
          <Button variant="secondary" size="lg" block onClick={onStop}>
            وقفت (سجّلي اللي ثبّتّيه)
          </Button>
        </>
      ) : (
        <>
          <div className="w-full">
            <Stepper label="مدة الثبات" unit="ث" value={value} onChange={onChange} step={5} min={5} max={90} />
          </div>
          <Button size="lg" block icon="play" onClick={onStart}>
            ابدئي المؤقت ({value} ث)
          </Button>
        </>
      )}
    </div>
  );
}

function HomeRest({
  endsAt,
  total,
  sound,
  nextName,
  nextIsNewExercise,
  onAdd,
  onClose,
}: {
  endsAt: number;
  total: number;
  sound: boolean;
  nextName: string;
  nextIsNewExercise: boolean;
  onAdd: () => void;
  onClose: () => void;
}) {
  const now = useNow(250);
  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const fired = useRef(false);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => btn.current?.focus(), []);
  useEffect(() => {
    if (left === 0 && !fired.current) {
      fired.current = true;
      playTimerEnd(sound);
      const t = window.setTimeout(onClose, 900);
      return () => window.clearTimeout(t);
    }
    if (left > 0) fired.current = false;
    return undefined;
  }, [left, sound, onClose]);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="وقت الراحة"
      className="anim-overlay fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-bg px-4"
    >
      <p className="text-heading">{left === 0 ? 'يلا نكمل!' : 'خذي راحتك'}</p>
      <Ring
        timer
        value={total ? Math.min(1, left / total) : 0}
        size={200}
        stroke={14}
        color={left === 0 ? colors.success.DEFAULT : colors.pink.ink}
        label={`باقي ${left} ثانية`}
      >
        <span className="num text-[3rem] font-bold leading-none">{left}</span>
        <span className="text-caption text-muted">ثانية</span>
      </Ring>
      <p className="text-center text-muted">
        {nextIsNewExercise ? 'الجاي: ' : 'الجولة الجاية: '}
        <b className="text-navy">{nextName}</b>
      </p>
      <div className="flex w-full max-w-xs gap-3">
        <Button variant="secondary" size="lg" className="flex-1" onClick={onAdd}>
          +15 ث
        </Button>
        <Button ref={btn} size="lg" className="flex-1" iconEnd="next" onClick={onClose}>
          يلا
        </Button>
      </div>
    </div>
  );
}

/* ───────────── Finished ───────────── */

function HomeSummary({ session, onClose }: { session: HomeSession; onClose: () => void }) {
  const t = homeTotals(session.sets);
  const minutes = Math.max(1, Math.round((session.finishedAt - session.startedAt) / 60000));
  const w = HOME_WORKOUTS.find((x) => x.id === session.workoutId)!;
  // Exercises where she reached the top of the range in every set → suggest the harder version next time.
  const ready = w.exerciseIds
    .map((id) => HOME_EXERCISES[id]!)
    .filter((ex: HomeExercise) => {
      const mine = session.sets.filter((s) => s.exerciseId === ex.id).map((s) => s.value);
      return mine.length > 0 && homeHint(mine, homePrescription(ex, session.week, session.light).target) === 'progress';
    });
  return (
    <main id="main" className="anim-screen safe-top mx-auto flex min-h-dvh max-w-xl flex-col px-4 pb-6">
      <Confetti />
      <div className="mt-8 text-center">
        <span className="medal anim-cheer mx-auto inline-flex h-20 w-20 items-center justify-center rounded-full text-white">
          <DuoIcon name="medal" tone="sun" size={46} />
        </span>
        <h1 className="mt-3 text-display" data-testid="done-title">
          {pickFresh(PRAISE, [], session.startedAt / 1000)}
        </h1>
        <p className="text-muted">خلصتي تمرين البيت — {w.nameAr}. ما فوّتي يومك.</p>
      </div>
      <div className="mt-6 grid grid-cols-3 gap-3 text-center">
        {[
          [String(t.sets), 'جولة', 'dumbbell', 'pink'],
          [String(minutes), 'دقيقة', 'timer', 'blue'],
          [String(t.reps), 'تكرار', 'muscle', 'sun'],
        ].map(([v, l, ic, tn]) => (
          <div key={l} className="rounded-xl bg-surface p-3 shadow-soft">
            <DuoTile name={ic as 'dumbbell'} tone={tn as 'pink'} size="sm" />
            <p className="num text-display">{v}</p>
            <p className="text-caption text-muted">{l}</p>
          </div>
        ))}
      </div>
      {t.holdSecs > 0 && (
        <p className="mt-3 text-center text-muted">
          + ثبات <Num>{t.holdSecs}</Num> ثانية
        </p>
      )}
      {ready.length > 0 && (
        <Card className="mt-4">
          <h2 className="mb-1 flex items-center gap-2 text-heading">
            <DuoIcon name="sparkle" tone="sun" size={28} className="text-navy" /> جاهزة للأصعب
          </h2>
          <ul className="space-y-1">
            {ready.map((e) => (
              <li key={e.id}>
                <b>{e.nameAr}:</b> {e.harder}
              </li>
            ))}
          </ul>
        </Card>
      )}
      <p className="mt-4 text-center text-muted">تمرين البيت انحسب في عادة «تمرين» اليوم. ارتاحي واشربي موية 💧</p>
      <div className="flex-1" />
      <Button size="lg" block className="mt-4" onClick={onClose}>
        تمام
      </Button>
    </main>
  );
}

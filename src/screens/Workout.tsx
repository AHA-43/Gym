import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useEffect, useMemo, useRef, useState, type TouchEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { BottomSheet } from '../components/BottomSheet';
import { Caution, HowTo, SetupGuideView, VideoLink } from '../components/HowTo';
import { Icon, type IconName } from '../components/Icon';
import { Illustration } from '../components/Illustration';
import { Stepper } from '../components/Stepper';
import { Hint } from '../components/Hint';
import { SwipeAction } from '../components/SwipeAction';
import { DuoIcon } from '../components/DuoIcon';
import { db } from '../db/schema';
import { checkReps, checkWeight } from '../logic/plausibility';
import { quickReps, quickWeights } from '../logic/quick';
import { halfwayReached } from '../logic/peak';
import { useToast } from '../components/Toast';
import { Badge, Button, Disclosure, EmptyState, IconButton, KgReps, Num, ProgressDots, Skeleton, T, cx } from '../components/ui';
import { MachineSettingsSheet } from '../components/workout/MachineSettingsSheet';
import { RestOverlay } from '../components/workout/RestOverlay';
import { BusySheet, ConfirmJumpSheet, MoreSheet, OrderSheet, PainSheet, type InputIssue } from '../components/workout/Sheets';
import { activeExercise, alternativesOf, getExercise, videoUrl } from '../data/exercises';
import { embedUrl, youtubeId } from '../lib/youtube';
import { WARMUP } from '../data/program';
import {
  applyLight,
  deleteSession,
  restoreSession,
  deleteSet,
  finishSession,
  getActiveSession,
  getMachineSetting,
  lastPerformance,
  logPain,
  logSet,
  saveSession,
  sessionsWithExercise,
  setEffort,
  setsForSession,
  suggestionFor,
  updateSettings,
} from '../db/repo';
import { applyRec, exerciseRec } from '../db/engine';
import type { Session, SetLog, Settings } from '../db/schema';
import { playCheer, playPR, unlockAudio } from '../hooks/feedback';
import { useSettings, useWakeLock } from '../hooks/useApp';
import { HONESTY_INTRO, evaluateHonesty } from '../logic/honesty';
import { EFFORT_HINT_AR, restSeconds, warmupSets } from '../logic/program';
import { livePivot } from '../logic/predictiveCoachEngine';
import { fmtKg } from '../logic/progression';
import { REST_LINES, SET_CHEERS, pick } from '../logic/achievements';
import {
  firstIncompleteBlock,
  moveInOrder,
  moveToLater,
  nextIncompleteCursor,
  replaceBlock,
  slotComplete,
  updateSlot,
  workSetsFor,
  type LiftBlock,
} from '../logic/sessionModel';

const BLOCK_LABEL: Record<LiftBlock['label'], string> = { main: 'تمرين', arms: 'ذراع', abs: 'بطن' };

export function Workout() {
  const session = useLiveQuery(async () => (await getActiveSession()) ?? null, []);
  const sets = useLiveQuery(async () => (session ? setsForSession(session.id) : []), [session?.id]);
  const settings = useSettings();
  useWakeLock(!!session);

  if (session === undefined || sets === undefined || !settings) {
    return (
      <div className="mx-auto max-w-xl space-y-3 p-4 pt-8" aria-busy="true" aria-label="جاري التحميل">
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }
  if (session === null) {
    return (
      <main id="main" className="mx-auto max-w-xl p-4 pt-10">
        <EmptyState
          icon="lift"
          title="ما فيه تمرين شغال الحين"
          body="ابدئي تمرين اليوم من صفحة «اليوم»."
          action={<NavButton to="/" label="روحي لليوم" />}
        />
      </main>
    );
  }
  const block = session.blocks[session.blockIndex];
  if (!block) return <Navigate to={`/summary/${session.id}`} replace />;
  if (block.type === 'cardio') return <Navigate to="/cardio" replace />;
  return <LiftView key={session.blockIndex} session={session} sets={sets} block={block} settings={settings} />;
}

function NavButton({ to, label }: { to: string; label: string }) {
  const nav = useNavigate();
  return (
    <Button size="lg" onClick={() => nav(to)}>
      {label}
    </Button>
  );
}

type SheetName = 'none' | 'machine' | 'busy' | 'pain' | 'order' | 'more' | 'howto' | 'confirm' | 'zoom' | 'video';

function LiftView({ session, sets, block, settings }: { session: Session; sets: SetLog[]; block: LiftBlock; settings: Settings }) {
  const nav = useNavigate();
  const toast = useToast();
  const bi = session.blockIndex;
  const cursor = Math.min(Math.max(0, session.cursor), block.order.length - 1);
  const si = block.order[cursor]!;
  const slot = block.slots[si]!;
  const main = getExercise(slot.exerciseId);
  const alts = alternativesOf(main);
  const ex = activeExercise(slot);
  const done = workSetsFor(sets, bi, si);
  const setIndex = done.length;
  const complete = slotComplete(slot, done.length);
  const [sheet, setSheet] = useState<SheetName>('none');
  const [pivotDone, setPivotDone] = useState('');
  const [issue, setIssue] = useState<InputIssue | null>(null);
  const [repsErr, setRepsErr] = useState('');
  const [honestyMsg, setHonestyMsg] = useState<string | undefined>();
  const [lastPR, setLastPR] = useState(false);
  const busyRef = useRef(false);

  const data = useLiveQuery(async () => {
    const [sug, last, ms, count, smart] = await Promise.all([
      suggestionFor(ex.id, slot.reps, session.id),
      lastPerformance(ex.id, session.id),
      getMachineSetting(ex.id),
      sessionsWithExercise(ex.id),
      exerciseRec(ex.id, { today: session.date, nowMs: Date.now(), week: session.week, nextDayId: session.dayId }),
    ]);
    return { sug, last, ms, count, smart };
  }, [ex.id, session.id, slot.reps[0], slot.reps[1]]);
  const alt = (data?.ms?.preferredAltId ? alts.find((a) => a.id === data.ms!.preferredAltId) : undefined) ?? alts[0];

  // ── Form state, pre-filled (recognition over recall) ──
  const [weightIn, setWeight] = useState(0);
  const [repsIn, setReps] = useState(10);
  const weight = weightIn;
  const reps = repsIn;
  const initKey = useRef('');
  // A smart decision she accepted on Today («تطبيق») for this exercise's next session.
  const accepted = settings.overrides?.[ex.id];
  const formKey = `${bi}-${si}-${ex.id}-${setIndex}`;
  useEffect(() => {
    if (!data || initKey.current === formKey) return;
    initKey.current = formKey;
    const prev = done.at(-1);
    if (prev) {
      setWeight(prev.weight);
      setReps(Math.max(prev.reps, slot.reps[0]) > slot.reps[1] ? slot.reps[1] : Math.max(prev.reps, slot.reps[0]));
    } else if (accepted) {
      setWeight(accepted.weight);
      setReps(accepted.reps);
    } else {
      setWeight(data.sug.weight);
      setReps(data.sug.kind === 'first-time' ? 12 : data.sug.targetReps);
    }
  }, [data, formKey, done, slot.reps, accepted]);

  // Clear a rest timer that ended long ago (e.g. app reopened).
  useEffect(() => {
    if (session.restEndsAt && session.restEndsAt < Date.now() - 5000) void saveSession({ ...session, restEndsAt: undefined });
  }, [session]);

  const firstTime = !!data && !data.last && !slot.learnDone && done.length === 0 && ex.kind !== 'abs';
  const pastSessions = data ? data.count - (done.length > 0 ? 1 : 0) : 0;
  const showWarmup = block.label === 'main' && bi === 0 && !session.warmupDone && cursor === 0 && done.length === 0;
  const isHonestySet = slot.honesty && !slot.useAlt && setIndex === slot.sets - 1 && !complete;
  const lastLog = useMemo(() => [...sets].sort((a, b) => b.timestamp - a.timestamp)[0], [sets]);
  const weightStep = data?.ms?.minJumpKg ?? 2.5;

  const save = useCallback((s: Session) => saveSession(s), []);

  const goCursor = (c: number) => void save({ ...session, cursor: c });

  // ── Primary action: log the set (1 tap) ──
  const doLog = async (confirmed = false, o?: { weight?: number; reps?: number }) => {
    const weight = o?.weight ?? weightIn;
    const reps = o?.reps ?? repsIn;
    if (busyRef.current) return;
    if (reps <= 0) {
      setRepsErr('اكتبي عدد التكرارات');
      toast({ message: 'اكتبي عدد التكرارات', icon: 'info' });
      return;
    }
    const prevW = done.at(-1)?.weight ?? data?.last?.weight;
    if (!confirmed) {
      const w = checkWeight(weight, prevW);
      const r = checkReps(reps, slot.reps[1]);
      const found = !w.ok ? ({ field: 'weight', messageAr: w.messageAr, suggested: w.suggested } as InputIssue) : !r.ok ? ({ field: 'reps', messageAr: r.messageAr, suggested: r.suggested } as InputIssue) : null;
      if (found) {
        setIssue(found);
        setSheet('confirm');
        return;
      }
    }
    busyRef.current = true;
    unlockAudio();
    const before = session;
    const honestyExtra = isHonestySet ? Math.max(0, reps - slot.reps[1]) : undefined;
    const log = await logSet({
      session,
      blockIndex: bi,
      slotIndex: si,
      setIndex,
      exerciseId: ex.id,
      slotExerciseId: main.id,
      weight,
      reps,
      isAlternative: slot.useAlt,
      kind: 'work',
      honestyExtra,
    });
    if (accepted) {
      const { [ex.id]: _used, ...rest } = settings.overrides ?? {};
      void updateSettings({ overrides: rest });
    }
    if (log.isPR) playPR(settings.sound);
    else playCheer(settings.sound);
    setLastPR(!!log.isPR);
    setHonestyMsg(honestyExtra !== undefined ? evaluateHonesty(reps, slot.reps[1], weight, ex.stepKg).messageAr : undefined);

    const newSets = [...sets, log];
    let s2: Session = { ...session, warmupDone: true };
    if (!slot.learnDone) s2 = updateSlot(s2, bi, si, { learnDone: true });
    const nowComplete = slotComplete(slot, done.length + 1);
    const nextC = nowComplete ? nextIncompleteCursor(block, bi, newSets, cursor) : cursor;
    const rest = restSeconds(ex.compound, { compound: settings.restCompound, other: settings.restOther });

    if (nowComplete && nextC === -1) {
      const nb = firstIncompleteBlock(s2, newSets, bi + 1);
      s2 = { ...s2, restEndsAt: undefined };
      if (nb === -1) {
        await save(s2);
        await finishSession(s2.id);
        busyRef.current = false;
        nav(`/summary/${s2.id}`);
        return;
      }
      s2 = { ...s2, blockIndex: nb, cursor: 0 };
      await save(s2);
      busyRef.current = false;
      const nextBlock = s2.blocks[nb]!;
      if (nextBlock.type === 'cardio' && nextBlock.label === 'post') nav(`/summary/${s2.id}`);
      else if (nextBlock.type === 'cardio') nav('/cardio');
      return;
    }
    s2 = { ...s2, cursor: nextC, restEndsAt: Date.now() + rest * 1000, restTotal: rest };
    await save(s2);
    busyRef.current = false;
    const planned = session.blocks.reduce((a, b) => a + (b.type === 'lift' ? b.slots.reduce((x, sl) => x + (sl.skipped ? 0 : sl.sets), 0) : 0), 0);
    const half = halfwayReached(sets.length, sets.length + 1, planned);
    toast({
      message: log.isPR ? 'رقم جديد! انحفظت الجولة 🏆' : half ? 'نص التمرين خلص! 💪 انحفظت الجولة' : `${pick(SET_CHEERS, sets.length)} انحفظت الجولة`,
      icon: log.isPR ? 'trophy' : 'check',
      actionLabel: 'تراجعي',
      onAction: () => {
        void deleteSet(log.id).then(() => save({ ...before, restEndsAt: undefined }));
      },
    });
  };

  // Forgiving: take back the last logged set (swipe or trash), with undo.
  const removeLastSet = async (d: SetLog) => {
    await deleteSet(d.id);
    await save({ ...session, restEndsAt: undefined });
    toast({
      message: 'حذفنا الجولة',
      icon: 'trash',
      actionLabel: 'تراجعي',
      onAction: () => void db.sets.put(d),
    });
  };

  const endSession = async () => {
    setSheet('none');
    const before = session;
    await finishSession(session.id);
    nav(`/summary/${session.id}`);
    toast({
      message: 'خلصتي تمرين اليوم',
      actionLabel: 'تراجعي',
      onAction: () => {
        void save({ ...before, status: 'active', finishedAt: undefined }).then(() => nav('/workout'));
      },
    });
  };

  const removeWorkout = async () => {
    setSheet('none');
    const snap = await deleteSession(session.id);
    nav('/');
    if (snap)
      toast({
        message: 'حذفنا التمرين',
        icon: 'trash',
        actionLabel: 'تراجعي',
        durationMs: 8000,
        onAction: () => void restoreSession(snap).then(() => nav('/workout')),
      });
  };

  const skipSlot = async () => {
    setSheet('none');
    let s2 = updateSlot(session, bi, si, { skipped: true });
    const b2 = s2.blocks[bi] as LiftBlock;
    const nc = nextIncompleteCursor(b2, bi, sets, cursor);
    if (nc === -1) {
      const nb = firstIncompleteBlock(s2, sets, bi + 1);
      if (nb === -1) {
        await save(s2);
        await endSession();
        return;
      }
      s2 = { ...s2, blockIndex: nb, cursor: 0 };
    } else s2 = { ...s2, cursor: nc };
    await save(s2);
    toast({ message: 'تخطينا التمرين', actionLabel: 'تراجعي', onAction: () => void save(session) });
  };

  const switchAlt = async (on: boolean, pain = false, altId?: string) => {
    setSheet('none');
    const chosen = on ? (alts.find((a) => a.id === altId) ?? alt) : undefined;
    await save(updateSlot(session, bi, si, { useAlt: on, altId: chosen?.id, ...(pain ? { painFlag: true } : {}) }));
    toast({
      message: chosen ? `بدّلنا: ${chosen.nameAr}` : `رجعنا لـ ${main.nameAr}`,
      icon: 'swap',
      actionLabel: 'تراجعي',
      onAction: () => void save(session),
    });
  };

  const later = async () => {
    setSheet('none');
    const b2 = moveToLater(block, cursor);
    await save({ ...replaceBlock(session, bi, b2), cursor: Math.min(cursor, b2.order.length - 1) });
    toast({ message: 'حطيناه في «بعدين» — نرجع له آخر شي', icon: 'later', actionLabel: 'تراجعي', onAction: () => void save(session) });
  };

  const pain = async (action: 'alternative' | 'skip' | 'end') => {
    await logPain({ sessionId: session.id, exerciseId: ex.id, action });
    if (action === 'alternative') return switchAlt(true, true);
    if (action === 'skip') {
      setSheet('none');
      await save(updateSlot(session, bi, si, { painStopped: true }));
      const s3 = updateSlot(session, bi, si, { painStopped: true });
      const nc = nextIncompleteCursor(s3.blocks[bi] as LiftBlock, bi, sets, cursor);
      if (nc === -1) {
        const nb = firstIncompleteBlock(s3, sets, bi + 1);
        if (nb === -1) return endSession();
        await save({ ...s3, blockIndex: nb, cursor: 0 });
      } else await save({ ...s3, cursor: nc });
      toast({ message: 'تمام، وقفنا هالتمرين', icon: 'heart' });
      return;
    }
    await save(updateSlot(session, bi, si, { painStopped: true }));
    return endSession();
  };

  const toggleLight = async () => {
    const on = !session.light;
    await save(applyLight(session, on));
    toast({ message: on ? 'يوم خفيف: جولة أقل بكل تمرين' : 'رجعنا للجولات العادية', icon: 'feather' });
  };

  // ── Swipe between exercises (RTL: next = swipe left) ──
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    if (t) touch.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: TouchEvent) => {
    const t = e.changedTouches[0];
    const s = touch.current;
    touch.current = null;
    if (!t || !s) return;
    const dx = t.clientX - s.x;
    if (Math.abs(dx) < 70 || Math.abs(t.clientY - s.y) > 50) return;
    if (dx < 0 && cursor < block.order.length - 1) goCursor(cursor + 1);
    if (dx > 0 && cursor > 0) goCursor(cursor - 1);
  };

  // After logging, the view already shows the next set/exercise: preview it in the rest overlay.
  const restPreview =
    done.length > 0
      ? { label: `الجولة ${done.length + 1} من ${slot.sets}`, detail: `${fmtKg(weight)} كجم × ${reps}` }
      : { label: `التمرين الجاي: ${ex.nameAr}`, detail: `${slot.sets} × ${slot.reps[0]}–${slot.reps[1]}` };

  const ms = data?.ms;
  const msText = ms && (ms.seat || ms.pad || ms.note) ? [ms.seat && `المقعد ${ms.seat}`, ms.pad && `الوسادة ${ms.pad}`].filter(Boolean).join(' · ') || ms.note : null;
  const sug = data?.sug;
  const smart = data?.smart;
  // Live pivot: the first set came out well below expectation at high effort → offer to recalibrate the rest.
  const first = done[0];
  const pivotKey = `${session.id}-${bi}-${si}`;
  const pivot =
    first && done.length === 1 && first.effort && pivotDone !== pivotKey
      ? livePivot({ exerciseId: ex.id, weight: first.weight, reps: first.reps, effort: first.effort, rangeMin: slot.reps[0], remainingSets: slot.sets - done.length, stepKg: ex.stepKg })
      : null;
  const showSug =
    !!sug &&
    done.length === 0 &&
    !firstTime &&
    (['increase', 'back', 'deload', 'honesty-up', 'reps-first', 'hold-effort', 'hold-light'].includes(sug.kind) || !!sug.plateauNote);
  const position = `${BLOCK_LABEL[block.label]} ${cursor + 1} من ${block.order.length}`;
  const leftExercises = block.order.filter((oi) => oi !== si && !slotComplete(block.slots[oi]!, workSetsFor(sets, bi, oi).length) && !block.slots[oi]!.skipped).length;

  return (
    <div className="min-h-dvh bg-bg">
      {/* Header: status (exercise n/5 + set dots) */}
      <header className="scroll-shadow safe-top sticky top-0 z-30 border-b border-line bg-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center gap-2 px-2 py-1">
          <IconButton
            icon="close"
            label="اطلعي — التمرين ينحفظ"
            onClick={() => {
              nav('/');
              toast({ message: 'التمرين محفوظ، تكملين متى ما بغيتي', icon: 'check' });
            }}
          />
          <div className="flex min-w-0 flex-1 flex-col items-center">
            <p className="font-semibold" aria-live="polite">
              {position}
              {leftExercises > 0 && <span className="font-normal text-muted"> · {leftExercises === 1 ? 'باقي تمرين وحد' : leftExercises === 2 ? 'باقي تمرينين' : `باقي ${leftExercises} تمارين`}</span>}
            </p>
            <ProgressDots
              total={slot.sets}
              done={Math.min(done.length, slot.sets)}
              label={`الجولة ${Math.min(done.length + 1, slot.sets)} من ${slot.sets}، خلصتي ${done.length}`}
            />
          </div>
          <IconButton icon="list" label="ترتيب التمارين" onClick={() => setSheet('order')} />
        </div>
        {/* Exercise progress: one segment per exercise (filled = done, partial = in progress) */}
        <div className="mx-auto flex max-w-xl gap-1 px-4 pb-2" aria-hidden="true">
          {block.order.map((oi, c) => {
            const sl = block.slots[oi]!;
            const n = workSetsFor(sets, bi, oi).length;
            const frac = slotComplete(sl, n) ? 1 : Math.min(1, n / sl.sets);
            return (
              <span key={oi} className={cx('h-1.5 flex-1 overflow-hidden rounded-full bg-[#DCE3EE]', c === cursor && 'ring-2 ring-pink-100')}>
                <span className="journey-fill block h-full rounded-full transition-all duration-slow" style={{ width: `${frac * 100}%` }} />
              </span>
            );
          })}
        </div>
        {session.light && (
          <p className="pb-1 text-center">
            <Badge tone="pink" icon="feather">
              يوم خفيف
            </Badge>
          </p>
        )}
      </header>

      <main id="main" className="anim-step mx-auto max-w-xl px-4 pb-48 pt-3" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} key={`${si}-${ex.id}`}>
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => setSheet('zoom')}
            aria-label={`كبّري رسمة ${ex.nameAr} وشوفي ضبط الجهاز`}
            className="pressable relative w-[38%] max-w-[144px] shrink-0 rounded-lg"
          >
            <Illustration name={ex.illustration} className="wipe-in h-auto w-full rounded-lg" animate={firstTime} />
            <span className="absolute bottom-1 start-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-surface/90 text-blue-ink shadow-soft" aria-hidden="true">
              <Icon name="plus" size={14} />
            </span>
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="text-title">{ex.nameAr}</h1>
            {settings.showEnglish && (
              <p className="text-caption text-muted" lang="en" dir="ltr" style={{ textAlign: 'right' }}>
                {ex.nameEn}
              </p>
            )}
            <p className="text-caption text-muted">{ex.muscles}</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {slot.useAlt && <Badge tone="warning" icon="swap">البديل</Badge>}
              {slot.later && <Badge tone="neutral">من «بعدين»</Badge>}
              {slot.heavy && <Badge tone="pink">أثقل · 8–10</Badge>}
            </div>
            {alts.length > 0 && (
              <button
                type="button"
                onClick={() => setSheet('busy')}
                className="pressable mt-2 inline-flex min-h-tap items-center gap-1.5 rounded-full border-2 border-blue-300 px-3 text-caption font-semibold text-blue-ink"
              >
                <Icon name="swap" size={16} />
                بدّلي التمرين
              </button>
            )}
          </div>
        </div>

        {/* Machine settings chip — recognition over recall */}
        <button
          type="button"
          onClick={() => setSheet('machine')}
          className={cx(
            'pressable mt-3 flex min-h-tap w-full items-center gap-2 rounded-lg px-3 text-start',
            msText ? 'bg-blue-100 text-blue-ink' : 'border-2 border-dashed border-blue-300 text-blue-ink',
          )}
        >
          <Icon name="settings" size={20} />
          <span className="min-w-0 flex-1 truncate font-semibold">{msText ? `إعدادات الجهاز: ${msText}` : 'أضيفي إعدادات الجهاز'}</span>
          {ms?.photo && <Icon name="camera" size={18} />}
          <Icon name="next" size={18} />
        </button>

        {/* Plan + last time */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="font-semibold">
            <Num>
              {slot.sets} × {slot.reps[0] === slot.reps[1] ? slot.reps[0] : `${slot.reps[0]}–${slot.reps[1]}`}
            </Num>{' '}
            {ex.repsNote ?? ''}
          </p>
          {data?.last ? (
            <p className="text-muted">
              المرة اللي فاتت: <KgReps className="font-semibold text-navy" kg={fmtKg(data.last.weight)} reps={data.last.reps} />
            </p>
          ) : (
            data && <p className="text-muted">أول مرة على هالجهاز</p>
          )}
        </div>
        <p className="text-caption text-muted">{EFFORT_HINT_AR[slot.effort]}</p>

        {showWarmup && (
          <div className="mt-3 rounded-xl bg-surface p-3 shadow-soft">
            <p className="flex items-center gap-2 font-semibold">
              <Icon name="clock" size={20} className="text-blue-ink" /> الإحماء أول
            </p>
            <p className="mt-1">
              <T>{WARMUP.warmup.headline}</T>
            </p>
            {!firstTime && weight > 2.5 && (
              <p className="mt-1 text-muted">
                بعدها:{' '}
                {warmupSets(weight).map((w, i) => (
                  <span key={i}>
                    {i > 0 && '، '}
                    جولة <KgReps kg={fmtKg(w.weight)} reps={w.reps} />
                  </span>
                ))}
              </p>
            )}
            <Button variant="ghost" className="mt-1 -ms-3" icon="check" onClick={() => void save({ ...session, warmupDone: true })}>
              خلصت الإحماء
            </Button>
          </div>
        )}

        {pivot && (
          <div className="mt-3 rounded-xl border-2 border-blue-400 bg-blue-100 p-3 text-navy" role="note" data-pivot>
            <p className="flex items-center gap-2 font-bold text-blue-ink">
              <Icon name="star" size={20} /> تكييف الحصة
            </p>
            <p className="mt-1">{pivot.messageAr}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button
                icon="check"
                onClick={() => {
                  setPivotDone(pivotKey);
                  setWeight(pivot.newWeight);
                  if (pivot.trimSet) void save(updateSlot(session, bi, si, { sets: Math.max(done.length + 1, slot.sets - 1) }));
                  toast({ message: `عدّلنا الباقي على ${fmtKg(pivot.newWeight)} كجم`, icon: 'check' });
                }}
              >
                تكييف الحصة الآن
              </Button>
              <Button variant="ghost" onClick={() => setPivotDone(pivotKey)}>
                لا، كمّلي كما هي
              </Button>
            </div>
          </div>
        )}

        {smart && done.length === 0 && !firstTime && !accepted && (
          <div className="mt-3 rounded-xl border-2 border-pink-400 bg-pink-100 p-3 text-navy" role="note" data-smart={smart.kind}>
            <p className="flex items-center gap-2 font-bold text-pink-ink">
              <Icon name="star" size={20} /> {smart.title}
            </p>
            <p className="mt-1">
              <T>{smart.body}</T>
            </p>
            {smart.action.type === 'weight' ? (
              <Button
                className="mt-2"
                icon="check"
                onClick={() => {
                  const a = smart.action as Extract<typeof smart.action, { type: 'weight' }>;
                  setWeight(a.weight);
                  setReps(a.reps);
                  toast({ message: `${fmtKg(a.weight)} كجم × ${a.reps} جاهز`, icon: 'check' });
                }}
              >
                {smart.kind === 'progress' ? 'تطبيق الوزن المقترح' : smart.actionLabel}
              </Button>
            ) : (
              <Button
                className="mt-2"
                variant="secondary"
                onClick={() => void applyRec(smart, session.date).then((r) => toast({ message: r.message, icon: 'check' }))}
              >
                {smart.actionLabel}
              </Button>
            )}
          </div>
        )}

        {showSug && sug && (
          <div className="mt-3 rounded-xl bg-blue-100 p-3 text-navy" role="note">
            <p className="flex items-start gap-2">
              <Icon name={sug.kind === 'increase' || sug.kind === 'honesty-up' ? 'star' : 'info'} size={20} className="mt-0.5 shrink-0 text-blue-ink" />
              <span>
                <T>{sug.messageAr}</T>
              </span>
            </p>
            {sug.plateauNote && <p className="mt-2 text-muted">{sug.plateauNote}</p>}
            <p className="mt-1 text-caption text-muted">اقتراح بس — تقدرين تغيّرين الوزن.</p>
          </div>
        )}

        {!complete && !firstTime && setIndex === slot.sets - 1 && slot.sets > 1 && !isHonestySet && (
          <p className="mt-3 flex items-center justify-center gap-2 rounded-full bg-pink-100 px-3 py-1.5 font-semibold text-pink-ink anim-cheer">
            <Icon name="star" size={18} /> آخر جولة بهالتمرين — يلا!
          </p>
        )}

        {isHonestySet && (
          <div className="mt-3 rounded-xl border-2 border-pink-400 bg-pink-100 p-3">
            <p className="flex items-center gap-2 font-bold text-pink-ink">
              <Icon name="star" size={20} /> اختبار كل أسبوعين
            </p>
            <p className="mt-1">{HONESTY_INTRO}</p>
          </div>
        )}

        {firstTime ? (
          <LearnCard onSettings={() => setSheet('machine')} hasSettings={!!msText} />
        ) : complete ? (
          <div className="mt-4 rounded-xl bg-success-bg p-4 text-center">
            <p className="flex items-center justify-center gap-2 font-semibold text-success">
              <Icon name="check" /> {slot.skipped ? 'تخطيتيه' : slot.painStopped ? 'وقفتيه — ولا يهمك' : 'خلصتي هالتمرين'}
            </p>
          </div>
        ) : (
          <>
            {!firstTime && (
              <Hint id="workout-gestures" icon="target" title="طرق أسرع للتسجيل" className="mt-3">
                اسحبي الأرقام لليسار لتسجيل الجولة (أو اضغطي «تم»). واضغطي مطوّلًا على الرقم لقيم سريعة.
              </Hint>
            )}
            <SwipeAction
              className="mt-4"
              label="سجّلي"
              icon={<DuoIcon name="checklist" tone="mint" size={26} className="text-navy" />}
              onCommit={() => void doLog()}
            >
              <div className="space-y-3 py-0.5">
                <Stepper
                  label="الوزن"
                  unit="كجم"
                  value={weight}
                  onChange={setWeight}
                  step={weightStep}
                  min={0}
                  max={400}
                  quick={quickWeights(weight, done.at(-1)?.weight ?? data?.last?.weight, weightStep)}
                />
                <Stepper
                  label={ex.repsNote ? `التكرارات (${ex.repsNote})` : 'التكرارات'}
                  value={reps}
                  invalid={repsErr && reps <= 0 ? repsErr : undefined}
                  onChange={(v) => {
                    setRepsErr('');
                    setReps(v);
                  }}
                  step={1}
                  min={0}
                  max={60}
                  quick={quickReps(reps, slot.reps)}
                />
              </div>
            </SwipeAction>
          </>
        )}

        {done.length > 0 && (
          <>
            <ol className="mt-3 space-y-2" aria-label="جولاتك اليوم">
              {done.map((d, i) => {
                const last = i === done.length - 1;
                const row = (
                  <div className="flex items-center gap-2 rounded-xl bg-surface px-3 py-2 text-caption font-semibold shadow-soft">
                    <Icon name="check" size={16} className="text-success" />
                    <span className="flex-1">
                      جولة {i + 1}: <Num>{fmtKg(d.weight)} × {d.reps}</Num>
                    </span>
                    {d.isPR && <Icon name="trophy" size={16} className="text-pink-ink" aria-label="رقم جديد" />}
                    {last && <IconButton icon="trash" label={`احذفي جولة ${i + 1}`} onClick={() => void removeLastSet(d)} />}
                  </div>
                );
                return (
                  <li key={d.id}>
                    {last ? (
                      <SwipeAction label="احذفي" tone="pink" icon={<Icon name="trash" size={24} />} onCommit={() => void removeLastSet(d)}>
                        {row}
                      </SwipeAction>
                    ) : (
                      row
                    )}
                  </li>
                );
              })}
            </ol>
            <Hint id="workout-undo-set" icon="sparkle" className="mt-2">
              غلطتي في جولة؟ اسحبي آخر جولة لليسار أو اضغطي سلة المهملات، وتقدرين تتراجعين.
            </Hint>
          </>
        )}

        <div className="mt-4">
          <Disclosure key={`setup-${ex.id}-${pastSessions < 1}`} title="ضبط الجهاز والجلسة" icon="settings" defaultOpen={pastSessions < 1}>
            <SetupGuideView ex={ex} />
          </Disclosure>
        </div>
        <div className="mt-3">
          <Disclosure key={`${ex.id}-${pastSessions < 2}`} title="طريقة الأداء" icon="list" defaultOpen={pastSessions < 2}>
            <HowTo ex={ex} />
          </Disclosure>
        </div>
        {pastSessions >= 2 && (
          <div className="mt-3">
            <Caution ex={ex} />
          </div>
        )}
        <p className="mt-4 text-center text-caption text-muted">اسحبي الصفحة يمين أو يسار للتمرين الثاني <span className="nudge-x" aria-hidden="true">↔</span></p>
      </main>

      {/* Thumb zone: secondary row + one primary action */}
      <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto max-w-xl px-3 pt-2">
          <div className="mb-2 grid grid-cols-4 gap-1">
            {youtubeId(data?.ms?.videoUrl) ? (
              <Secondary icon="play" label="فيديوي" onClick={() => setSheet('video')} />
            ) : (
              <SecondaryLink href={videoUrl(ex)} icon="play" label="فيديو" />
            )}
            <Secondary icon="swap" label="بدّلي" onClick={() => setSheet('busy')} />
            <Secondary icon="heart" label="أحس بألم" onClick={() => setSheet('pain')} tone="pink" />
            <Secondary icon="more" label="المزيد" onClick={() => setSheet('more')} />
          </div>
          {firstTime ? (
            <Button
              size="lg"
              block
              icon="check"
              onClick={() => {
                void save(updateSlot(session, bi, si, { learnDone: true }));
                toast({ message: 'ممتازة! الحين اختاري وزن تسوين فيه 12', icon: 'star' });
              }}
            >
              خلصت الجولة الخفيفة
            </Button>
          ) : complete ? (
            <Button
              size="lg"
              block
              iconEnd="next"
              onClick={() => {
                const nc = nextIncompleteCursor(block, bi, sets, cursor);
                if (nc >= 0) goCursor(nc);
                else void endSession();
              }}
            >
              التمرين الجاي
            </Button>
          ) : (
            <Button
              size="lg"
              block
              onClick={(e) => {
                const el = e.currentTarget;
                el.classList.remove('done-flash');
                void el.offsetWidth;
                el.classList.add('done-flash');
                void doLog();
              }}
              className="text-title" aria-label={`تم — سجّلي الجولة ${setIndex + 1}: ${fmtKg(weight)} كجم × ${reps}`}>
              <Icon name="check" size={28} />
              تم
              <span className="text-body font-normal opacity-80">
                · الجولة <Num>{setIndex + 1}</Num>
              </span>
            </Button>
          )}
        </div>
      </div>

      {session.restEndsAt && (
        <RestOverlay
          endsAt={session.restEndsAt}
          total={session.restTotal ?? 90}
          sound={settings.sound}
          onAdd={() => void save({ ...session, restEndsAt: (session.restEndsAt ?? Date.now()) + 15_000, restTotal: (session.restTotal ?? 90) + 15 })}
          onSkip={() => void save({ ...session, restEndsAt: undefined })}
          onDone={() => void save({ ...session, restEndsAt: undefined })}
          effort={lastLog?.effort}
          onEffort={(e) => lastLog && void setEffort(lastLog.id, e)}
          nextLabel={restPreview.label}
          nextDetail={restPreview.detail}
          cue={done.length === 0 ? ex.caution : undefined}
          cheer={pick(REST_LINES, sets.length)}
          isPR={lastPR}
          honestyMessage={honestyMsg}
        />
      )}

      <MachineSettingsSheet open={sheet === 'machine'} onClose={() => setSheet('none')} exerciseId={ex.id} exerciseName={ex.nameAr} current={ms} />
      <BusySheet
        open={sheet === 'busy'}
        onClose={() => setSheet('none')}
        main={main}
        alts={alts}
        current={ex}
        usingAlt={slot.useAlt}
        canLater={block.order.length > 1 && !complete}
        onUseAlt={(id) => void switchAlt(true, false, id)}
        onUseMain={() => void switchAlt(false)}
        onLater={() => void later()}
      />
      <PainSheet
        open={sheet === 'pain'}
        onClose={() => setSheet('none')}
        alt={alt}
        usingAlt={slot.useAlt}
        onAlt={() => void pain('alternative')}
        onSkip={() => void pain('skip')}
        onEnd={() => void pain('end')}
      />
      <OrderSheet
        open={sheet === 'order'}
        onClose={() => setSheet('none')}
        block={block}
        blockIndex={bi}
        sets={sets}
        cursor={cursor}
        onJump={(c) => {
          setSheet('none');
          goCursor(c);
        }}
        onMove={(c, d) => {
          const b2 = moveInOrder(block, c, d);
          const newCursor = c === cursor ? c + d : c + d === cursor ? c : cursor;
          void save({ ...replaceBlock(session, bi, b2), cursor: newCursor });
        }}
      />
      <MoreSheet
        open={sheet === 'more'}
        onClose={() => setSheet('none')}
        light={session.light}
        onToggleLight={() => void toggleLight()}
        onSkip={() => void skipSlot()}
        onEnd={() => void endSession()}
        onHowTo={() => setSheet('howto')}
        onDelete={() => void removeWorkout()}
      />
      <BottomSheet open={sheet === 'video'} onClose={() => setSheet('none')} title={`فيديو: ${ex.nameAr}`}>
        {youtubeId(data?.ms?.videoUrl) && sheet === 'video' && (
          <div className="aspect-video w-full overflow-hidden rounded-xl bg-ink">
            <iframe
              src={embedUrl(youtubeId(data?.ms?.videoUrl)!)}
              title={`فيديو ${ex.nameAr}`}
              className="h-full w-full"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        )}
        <p className="mt-2 text-caption text-muted">تقدرين تغيّرين الفيديو من «إعدادات الجهاز».</p>
      </BottomSheet>
      <BottomSheet open={sheet === 'zoom'} onClose={() => setSheet('none')} title={ex.nameAr}>
        <Illustration name={ex.illustration} title={`رسمة متحركة: ${ex.nameAr}`} className="w-full rounded-xl" animate />
        <p className="mt-2 text-center text-caption text-muted">الحركة من البداية للنهاية — والسهم يوضح الاتجاه</p>
        <div className="my-3 flex justify-center">
          <VideoLink ex={ex} />
        </div>
        <h3 className="mb-2 text-heading">ضبط الجهاز والجلسة</h3>
        <SetupGuideView ex={ex} />
      </BottomSheet>
      <BottomSheet open={sheet === 'howto'} onClose={() => setSheet('none')} title={ex.nameAr}>
        <HowTo ex={ex} />
      </BottomSheet>
      <ConfirmJumpSheet
        open={sheet === 'confirm'}
        onClose={() => setSheet('none')}
        issue={issue}
        onKeep={() => {
          setSheet('none');
          void doLog(true);
        }}
        onFix={(v) => {
          setSheet('none');
          if (issue?.field === 'reps') setReps(v);
          else setWeight(v);
          void doLog(true, issue?.field === 'reps' ? { reps: v } : { weight: v });
        }}
      />
    </div>
  );
}

function Secondary({ icon, label, onClick, tone }: { icon: IconName; label: string; onClick: () => void; tone?: 'pink' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'pressable flex min-h-tap flex-col items-center justify-center rounded-lg py-1 text-caption font-semibold hover:bg-bg',
        tone === 'pink' ? 'text-pink-ink' : 'text-navy',
      )}
    >
      <Icon name={icon} size={22} />
      {label}
    </button>
  );
}

function SecondaryLink({ href, icon, label }: { href: string; icon: IconName; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="pressable flex min-h-tap flex-col items-center justify-center rounded-lg py-1 text-caption font-semibold text-navy hover:bg-bg"
    >
      <Icon name={icon} size={22} />
      {label}
      <span className="sr-only">فيديو الشرح على يوتيوب</span>
    </a>
  );
}

/** «تعرّفي على الجهاز» — first time on a machine. */
function LearnCard({ onSettings, hasSettings }: { onSettings: () => void; hasSettings: boolean }) {
  return (
    <section className="mt-4 rounded-xl border-2 border-blue-300 bg-surface p-4 shadow-soft" aria-labelledby="learn-title">
      <h2 id="learn-title" className="flex items-center gap-2 text-heading">
        <Icon name="star" className="text-pink-ink" /> تعرّفي على الجهاز
      </h2>
      <p className="mb-3 text-muted">أول مرة؟ ولا يهمك، نمشي خطوة خطوة.</p>
      <ol className="space-y-3">
        <li className="flex gap-3">
          <StepNum n={1} />
          <div className="flex-1">
            <p className="font-semibold">اضبطي المقعد والوسادة</p>
            <p className="text-caption text-muted">شوفي «ضبط الجهاز والجلسة» تحت — يقولك وين الكتف والركبة والمقعد.</p>
            <Button variant={hasSettings ? 'ghost' : 'secondary'} className="mt-1" icon={hasSettings ? 'check' : 'settings'} onClick={onSettings}>
              {hasSettings ? 'انحفظت الإعدادات' : 'احفظي إعدادات الجهاز'}
            </Button>
          </div>
        </li>
        <li className="flex gap-3">
          <StepNum n={2} />
          <p className="flex-1">
            <span className="font-semibold">جولة خفيفة جدًا × <Num>15</Num></span> عشان تتعلمين الحركة.
          </p>
        </li>
        <li className="flex gap-3">
          <StepNum n={3} />
          <p className="flex-1">بعدها اختاري وزن تسوين فيه <Num>12</Num> تكرار وتحسين إنك تقدرين <Num>3</Num> زيادة.</p>
        </li>
      </ol>
    </section>
  );
}

const StepNum = ({ n }: { n: number }) => (
  <span className="num inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-pink-100 font-bold text-pink-ink">{n}</span>
);


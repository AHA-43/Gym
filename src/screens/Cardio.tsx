import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { ExerciseMedia } from '../components/ExerciseMedia';
import { Ring } from '../components/Ring';
import { Stepper } from '../components/Stepper';
import { useToast } from '../components/Toast';
import { Button, Callout, IconButton, Num, SegmentedControl, Skeleton, T } from '../components/ui';
import { DAYS } from '../data/days';
import { CARDIO_DAY, INTERVALS, STRETCH_GROUPS, WARMUP } from '../data/program';
import { finishSession, getActiveSession, saveSession, setsForSession } from '../db/repo';
import type { Session, SessionBlock } from '../db/schema';
import { playTimerEnd, playTap, unlockAudio } from '../hooks/feedback';
import { useNow, useSettings, useWakeLock } from '../hooks/useApp';
import { saturdayCardio } from '../logic/program';
import { firstIncompleteBlock, replaceBlock } from '../logic/sessionModel';
import { colors } from '../styles/tokens';

type CardioBlock = Extract<SessionBlock, { type: 'cardio' }>;

export default function Cardio() {
  const session = useLiveQuery(async () => (await getActiveSession()) ?? null, []);
  const settings = useSettings();
  useWakeLock(!!session);
  if (session === undefined || !settings) return <Skeleton className="m-4 h-64" />;
  if (session === null) return <Navigate to="/" replace />;
  const block = session.blocks[session.blockIndex];
  if (!block || block.type !== 'cardio') return <Navigate to="/workout" replace />;
  return <CardioView session={session} block={block} sound={settings.sound} />;
}

export function elapsedMs(b: CardioBlock, now: number): number {
  return (b.accumMs ?? 0) + (b.runningSince ? now - b.runningSince : 0);
}

/** Interval phase from elapsed seconds (bike: 5' warm-up, 30" fast + 90" easy × 8, 5' cool-down). */
export function intervalPhase(sec: number): { label: string; left: number; round?: number; fast?: boolean } {
  const { warmupSec, fastSec, easySec, roundsMax, cooldownSec } = INTERVALS;
  if (sec < warmupSec) return { label: 'إحماء', left: warmupSec - sec };
  const t = sec - warmupSec;
  const cycle = fastSec + easySec;
  if (t < cycle * roundsMax) {
    const round = Math.floor(t / cycle) + 1;
    const inC = t % cycle;
    return inC < fastSec ? { label: 'سريع', left: fastSec - inC, round, fast: true } : { label: 'خفيف', left: cycle - inC, round };
  }
  const c = t - cycle * roundsMax;
  if (c < cooldownSec) return { label: 'تهدئة', left: cooldownSec - c };
  return { label: 'خلصتي!', left: 0 };
}

function CardioView({ session, block, sound }: { session: Session; block: CardioBlock; sound: boolean }) {
  const nav = useNavigate();
  // Smart recovery guard: today's cardio was kept easy (Zone 2), so no intervals.
  const zone2 = useSettings()?.zone2Date === session.date;
  const toast = useToast();
  const isMain = block.label === 'main';
  const plan = { ...saturdayCardio(Math.max(1, session.week)), ...(zone2 ? { intervalsAllowed: false } : {}) };
  const post = DAYS[session.dayId].postCardio;
  const running = !!block.runningSince;
  const now = useNow(500, running);
  const el = elapsedMs(block, now);
  const sec = Math.floor(el / 1000);
  const mode = zone2 ? 'steady' : (block.mode ?? 'steady');
  const targetMin = isMain ? plan.minutes : 10;
  const [stage, setStage] = useState<'cardio' | 'stretch'>('cardio');
  const [minutes, setMinutes] = useState<number>(isMain ? plan.minutes : 10);
  const touchedMinutes = useRef(false);
  useEffect(() => {
    if (!touchedMinutes.current && sec >= 60) setMinutes(Math.max(1, Math.round(sec / 60)));
  }, [sec]);

  const phase = mode === 'intervals' ? intervalPhase(sec) : null;
  const lastPhase = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!phase || !running) return;
    const key = `${phase.label}-${phase.round ?? ''}`;
    if (lastPhase.current && lastPhase.current !== key) playTimerEnd(sound);
    lastPhase.current = key;
  }, [phase, running, sound]);

  const update = (patch: Partial<CardioBlock>) => saveSession(replaceBlock(session, session.blockIndex, { ...block, ...patch }));

  const toggle = () => {
    unlockAudio();
    playTap(sound);
    if (running) void update({ runningSince: undefined, accumMs: el });
    else void update({ runningSince: Date.now() });
  };

  const complete = async (skipped: boolean) => {
    const b2: CardioBlock = {
      ...block,
      done: !skipped,
      skipped,
      minutes: skipped ? undefined : minutes,
      runningSince: undefined,
      accumMs: el,
    };
    let s2 = replaceBlock(session, session.blockIndex, b2);
    const sets = await setsForSession(session.id);
    const nb = firstIncompleteBlock(s2, sets, session.blockIndex + 1);
    if (block.label === 'post') {
      await saveSession(s2);
      setStage('stretch');
      return;
    }
    if (nb === -1) {
      await saveSession(s2);
      await finishSession(s2.id);
      nav(`/summary/${s2.id}`);
      return;
    }
    s2 = { ...s2, blockIndex: nb, cursor: 0 };
    await saveSession(s2);
    toast({ message: skipped ? 'تمام، نكمل للبطن' : 'كارديو ممتاز! الحين البطن، جولتين', icon: 'heart' });
    nav('/workout');
  };

  const finishAll = async () => {
    await finishSession(session.id);
    toast({ message: 'يعطيك العافية! خلصتي اليوم', icon: 'heart' });
    nav('/');
  };

  if (stage === 'stretch') {
    return (
      <main id="main" className="anim-screen safe-top mx-auto flex min-h-dvh max-w-xl flex-col px-4 pb-6">
        <h1 className="mt-6 text-title">{WARMUP.stretch.headline}</h1>
        <p className="mt-1 text-muted">
          <T>{WARMUP.stretch.body}</T>
        </p>
        <ul className="mt-4 grid grid-cols-2 gap-3">
          {STRETCH_GROUPS.map((g) => (
            <li key={g} className="rounded-xl bg-surface p-4 text-center font-semibold shadow-soft">
              {g}
              <span className="block text-caption font-normal text-muted">
                <Num>20–30</Num> ثانية
              </span>
            </li>
          ))}
        </ul>
        <div className="flex-1" />
        <div className="safe-bottom">
          <Button size="lg" block icon="check" onClick={() => void finishAll()}>
            خلصت التمدد
          </Button>
        </div>
      </main>
    );
  }

  const ringValue = phase ? (phase.fast ? phase.left / INTERVALS.fastSec : 0) : Math.min(1, sec / (targetMin * 60));
  const steadyPart = isMain && session.week <= 4 ? CARDIO_DAY.early.parts[sec < 15 * 60 ? 0 : 1] : undefined;

  return (
    <main id="main" className="anim-screen safe-top mx-auto flex min-h-dvh max-w-xl flex-col px-4 pb-4">
      <div className="flex items-center gap-2 pt-2">
        <IconButton icon="close" label="اطلعي — ينحفظ" onClick={() => nav('/')} />
        <h1 className="flex-1 text-center text-heading">{isMain ? 'يوم الكارديو' : 'كارديو بعد التمرين'}</h1>
        <span className="w-12" />
      </div>

      <div className="mt-2 flex items-center gap-3 rounded-xl bg-surface p-3 shadow-soft">
        <ExerciseMedia
          id={mode === 'intervals' ? 'bike' : (steadyPart?.illustration ?? post?.illustration ?? 'treadmill')}
          name={mode === 'intervals' ? 'bike' : (steadyPart?.illustration ?? post?.illustration ?? 'treadmill')}
          className="h-16 w-24 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">
            {mode === 'intervals'
              ? CARDIO_DAY.later.intervals.nameAr
              : steadyPart
                ? steadyPart.nameAr
                : isMain
                  ? 'أي جهاز كارديو فاضي'
                  : post?.nameAr}
          </p>
          <p className="text-caption text-muted">
            {isMain ? (
              mode === 'intervals' ? (
                'مرة وحدة بالأسبوع بس'
              ) : (
                <>
                  <Num>{plan.minutesAr}</Num> دقيقة — {CARDIO_DAY.early.intensity}
                </>
              )
            ) : (
              <>
                <Num>{post?.minutes ?? '10–15'}</Num> د · {post?.noteAr}
              </>
            )}
          </p>
        </div>
      </div>

      {zone2 && (
        <Callout as="p" className="mt-3 text-navy" role="note">
          اليوم كارديو خفيف (Zone 2): مشي أو دراجة بسرعة تقدرين تتكلمين فيها. هذا يحمي مفاصلك ويخلي عضلك يتعافى.
        </Callout>
      )}

      {isMain && plan.intervalsAllowed && sec === 0 && !running && (
        <div className="mt-3">
          <SegmentedControl
            label="نوع الكارديو"
            value={mode}
            onChange={(m) => void update({ mode: m })}
            options={[
              { value: 'steady', label: `مستمر ${plan.minutesAr} د` },
              { value: 'intervals', label: 'متقطع (دراجة)' },
            ]}
          />
        </div>
      )}

      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-4">
        <Ring
          timer
          value={ringValue}
          size={220}
          stroke={16}
          color={phase?.fast ? colors.pink.ink : colors.blue.ink}
          label={`مرّ ${Math.floor(sec / 60)} دقيقة و${sec % 60} ثانية`}
        >
          {phase ? (
            <>
              <span className="text-heading font-bold">{phase.label}</span>
              <span className="num text-[3rem] font-bold leading-none">{fmtClock(phase.left)}</span>
              {phase.round && (
                <span className="text-caption text-muted">
                  جولة <Num>{phase.round}</Num> من <Num>6–8</Num>
                </span>
              )}
            </>
          ) : (
            <>
              <span className="num text-[3rem] font-bold leading-none">{fmtClock(sec)}</span>
              <span className="text-caption text-muted">
                الهدف <Num>{isMain ? plan.minutesAr : (post?.minutes ?? '10–15')}</Num> د
              </span>
            </>
          )}
        </Ring>
        <Button
          variant={running ? 'secondary' : 'accent'}
          size="lg"
          icon={running ? 'clock' : 'play'}
          onClick={toggle}
          className="min-w-[180px]"
        >
          {running ? 'إيقاف مؤقت' : sec > 0 ? 'كمّلي' : 'ابدئي المؤقت'}
        </Button>
      </div>

      <div className="safe-bottom space-y-3">
        <Stepper
          label="كم دقيقة سويتي؟"
          unit="د"
          value={minutes}
          onChange={(v) => {
            touchedMinutes.current = true;
            setMinutes(v);
          }}
          step={5}
          min={0}
          max={120}
          size="md"
        />
        <Button size="lg" block icon="check" onClick={() => void complete(false)}>
          خلصت الكارديو
        </Button>
        <Button variant="ghost" block onClick={() => void complete(true)}>
          تخطي الكارديو اليوم
        </Button>
        <p className="text-center text-caption text-muted">
          <Icon name="info" size={14} className="inline" /> <T>{CARDIO_DAY.anyMachine}</T>
        </p>
      </div>
    </main>
  );
}

function fmtClock(s: number): string {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

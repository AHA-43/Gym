import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { AchievementTile, Confetti } from '../components/motivation';
import { deleteSession, restoreSession, updateSettings } from '../db/repo';
import { markTrainedToday } from '../lib/push';
import { useToast } from '../components/Toast';
import { loadAchievementInput } from '../hooks/useAchievements';
import { CountUp } from '../components/CountUp';
import { ACHIEVEMENTS, isUnlocked, totalVolume, type Achievement } from '../logic/achievements';
import { comparisonText, pickComparison, rungById } from '../logic/compare';
import { journeyProgress } from '../logic/journey';
import { isBigRecord } from '../logic/gift';
import { CLOSERS, PRAISE, PRAISE_PR, pickFresh } from '../logic/praise';
import { useNavigate, useParams } from 'react-router-dom';
import { playFanfare } from '../hooks/feedback';
import { DuoIcon, type DuoName, type DuoTone } from '../components/DuoIcon';
import { ExerciseMedia } from '../components/ExerciseMedia';
import { Badge, Button, Card, EmptyState, KgReps, Num, Skeleton, T } from '../components/ui';
import { DAYS } from '../data/days';
import { getExercise } from '../data/exercises';
import { db } from '../db/schema';
import { fmtKg } from '../logic/progression';
import { suggestionFor } from '../db/repo';
import { pickPeak } from '../logic/peak';
import { RevealText } from '../components/RevealText';
import { nextSession } from '../logic/program';
import { firstIncompleteBlock } from '../logic/sessionModel';

export default function Summary() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const data = useLiveQuery(async () => {
    const s = await db.sessions.get(id);
    if (!s) return null;
    const sets = (await db.sets.where('sessionId').equals(id).toArray()).filter((x) => x.kind === 'work');
    const exIds = [...new Set(sets.map((x) => x.exerciseId))];
    const firstTimes: string[] = [];
    for (const e of exIds) {
      const earlier = await db.sets
        .where('exerciseId')
        .equals(e)
        .filter((x) => x.kind === 'work' && x.sessionId !== id && x.timestamp < s.startedAt)
        .count();
      if (earlier === 0) firstTimes.push(e);
    }
    const all = await db.sessions.toArray();
    const recent = all
      .filter((x) => x.id !== id && x.compareId)
      .sort((a, b) => b.startedAt - a.startedAt)
      .slice(0, 12)
      .map((x) => x.compareId!);
    const doneAll = all.filter((x) => x.status === 'done' || x.id === id);
    const recentOf = (k: 'praise' | 'closer') =>
      all
        .filter((x) => x.id !== id && x[k])
        .sort((a, b) => b.startedAt - a.startedAt)
        .slice(0, 12)
        .map((x) => x[k]!);
    const prsHere = sets.filter((x) => x.isPR);
    const prevBest: Record<string, number> = {};
    for (const e of new Set(prsHere.map((x) => x.exerciseId))) {
      const earlier = await db.sets
        .where('exerciseId')
        .equals(e)
        .filter((x) => x.kind === 'work' && x.sessionId !== id && x.timestamp < s.startedAt)
        .toArray();
      prevBest[e] = earlier.length ? Math.max(...earlier.map((x) => x.weight)) : 0;
    }
    const gift = isBigRecord(sets, prevBest);
    // Sessions are counted in order: 1st … 4th of the week, whatever days she trained on.
    const progress = { done: doneAll.length, doneThisWeek: doneAll.length === 0 ? 0 : ((doneAll.length - 1) % 4) + 1 };
    const prev = all
      .filter((x) => x.id !== id && x.status === 'done' && x.dayId === s.dayId && !x.light && x.startedAt < s.startedAt)
      .sort((a, b) => b.startedAt - a.startedAt)[0];
    const prevVolume = prev
      ? totalVolume((await db.sets.where('sessionId').equals(prev.id).toArray()).filter((x) => x.kind === 'work'))
      : 0;
    // «جاهزة ترفعين؟»: next-time suggestion per exercise, only those ready for more weight.
    const ready: { id: string; weight: number }[] = [];
    if (s.status === 'done' && !s.light && !s.period) {
      for (const e of exIds) {
        const first = sets.find((x) => x.exerciseId === e)!;
        const blk = s.blocks[first.blockIndex];
        const slot = blk?.type === 'lift' ? blk.slots[first.slotIndex] : undefined;
        if (slot?.painStopped || slot?.painFlag) continue;
        const sug = await suggestionFor(e, slot?.reps ?? [10, 12]);
        if ((sug.kind === 'increase' || sug.kind === 'honesty-up') && sug.weight > 0) ready.push({ id: e, weight: sug.weight });
      }
    }
    return {
      s,
      sets,
      firstTimes,
      ready,
      prevVolume,
      recent,
      recentPraise: recentOf('praise'),
      recentCloser: recentOf('closer'),
      gift,
      progress,
    };
  }, [id]);

  if (data === undefined) return <Skeleton className="m-4 h-64" />;
  if (data === null)
    return (
      <main id="main" className="mx-auto max-w-xl p-4 pt-10">
        <EmptyState title="ما لقينا هالتمرين" action={<Button onClick={() => nav('/')}>رجوع لليوم</Button>} />
      </main>
    );

  return <SummaryView data={data} onNav={nav} />;
}

function SummaryView({
  data,
  onNav: nav,
}: {
  data: {
    s: import('../db/schema').Session;
    sets: import('../db/schema').SetLog[];
    firstTimes: string[];
    ready: { id: string; weight: number }[];
    prevVolume: number;
    recent: string[];
    recentPraise: string[];
    recentCloser: string[];
    gift: boolean;
    progress: { done: number; doneThisWeek: number };
  };
  onNav: (to: string) => void;
}) {
  const { s, sets, firstTimes, ready, prevVolume, recent, recentPraise, recentCloser, gift: giftNow, progress } = data;
  const toast = useToast();
  const [newBadges, setNewBadges] = useState<{ a: Achievement; current: number; target: number }[]>([]);
  const [party, setParty] = useState(false);
  useEffect(() => {
    let alive = true;
    void (async () => {
      const settings = await db.settings.get('app');
      if (s.status === 'done' && settings?.reminder?.enabled) void markTrainedToday(s.date);
      const input = await loadAchievementInput(s.week);
      const seen = new Set(settings?.seenBadges ?? []);
      const fresh = ACHIEVEMENTS.filter((a) => isUnlocked(a, input) && !seen.has(a.id)).map((a) => {
        const [current, target] = a.progress(input);
        return { a, current, target };
      });
      if (!alive) return;
      setNewBadges(fresh);
      setParty(sets.length > 0 || fresh.length > 0);
      if ((sets.length > 0 || fresh.length > 0) && Date.now() - (s.finishedAt ?? 0) < 120000) playFanfare(settings?.sound !== false);
      if (fresh.length) await updateSettings({ seenBadges: [...seen, ...fresh.map((f) => f.a.id)] });
    })();
    return () => {
      alive = false;
    };
    // Celebrate once per visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.id]);
  const prs = sets.filter((x) => x.isPR);
  const praise = s.praise ?? pickFresh(prs.length > 0 ? PRAISE_PR : PRAISE, recentPraise, s.startedAt / 1000);
  const closer = s.closer ?? pickFresh(CLOSERS, recentCloser, s.startedAt / 997);
  const gift = s.gift || giftNow;
  const volume = totalVolume(sets);
  const pickedCompare = pickComparison(volume, recent, s.startedAt / 1000);
  const savedRung = s.compareId ? rungById(s.compareId) : undefined;
  const compare = savedRung ? comparisonText(volume, savedRung) : (pickedCompare?.text ?? null);
  const compareToSave = pickedCompare?.id;
  useEffect(() => {
    // Keep the pick once the workout is done, so it never changes and the next ones avoid it.
    if (s.status !== 'done') return;
    const patch: Partial<import('../db/schema').Session> = {};
    if (!s.compareId && compareToSave) patch.compareId = compareToSave;
    if (!s.praise) patch.praise = praise;
    if (!s.closer) patch.closer = closer;
    if (gift && !s.gift) patch.gift = true;
    if (Object.keys(patch).length > 0) void db.sessions.update(s.id, patch);
  }, [s.id, s.status, s.compareId, s.praise, s.closer, s.gift, gift, compareToSave, praise, closer]);
  const journey = journeyProgress({ done: progress.done, week: s.week, doneThisWeek: progress.doneThisWeek });
  const end = s.finishedAt ?? Date.now();
  const minutes = Math.max(1, Math.round((end - s.startedAt) / 60000));
  const peak = pickPeak(sets);
  const next = nextSession(progress.done);
  const pending = s.status === 'active' ? firstIncompleteBlock(s, sets, s.blockIndex) : -1;
  const pendingCardio = pending >= 0 && s.blocks[pending]?.type === 'cardio';
  const post = DAYS[s.dayId].postCardio;
  const cardioDone = s.blocks
    .filter((b) => b.type === 'cardio' && b.done)
    .reduce((a, b) => a + (b.type === 'cardio' ? (b.minutes ?? 0) : 0), 0);

  return (
    <main id="main" className="anim-screen safe-top mx-auto flex min-h-dvh max-w-xl flex-col px-4 pb-6">
      {party && <Confetti />}
      <div className="mt-8 text-center">
        <span className="medal anim-cheer mx-auto inline-flex h-20 w-20 items-center justify-center rounded-full text-white">
          <DuoIcon name="medal" tone="sun" size={46} />
        </span>
        <h1 className="mt-3 text-display" data-testid="done-title">
          <RevealText text={praise} gradient />
        </h1>
        <p className="text-muted">
          {DAYS[s.dayId].nameAr} · {closer}
        </p>
      </div>

      {gift && (
        <div className="glow-border mt-5" data-testid="gift">
          <Card className="text-center">
            <p className="text-display" aria-hidden="true">
              🎁
            </p>
            <h2 className="text-title">عندك هدية مني!</h2>
            <p className="text-muted">رقمك اليوم قوي مرة، فخورين فيك.</p>
          </Card>
        </div>
      )}

      <Card className="mt-5">
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-bold">رحلتك</p>
          <p className="text-caption text-muted">
            حصة <Num>{journey.done}</Num> من <Num>{journey.total}</Num>
          </p>
        </div>
        <div
          className="mt-2 h-3 overflow-hidden rounded-full bg-blue-100"
          role="img"
          aria-label={`أنجزتي ${Math.round(journey.pct)}% من الرحلة`}
        >
          <div className="journey-fill fill-grow h-full rounded-full" style={{ width: `${Math.max(3, journey.pct)}%` }} />
        </div>
        {journey.finished ? (
          <p className="mt-2 font-semibold text-pink-ink">{journey.line}</p>
        ) : (
          <>
            <p className="mt-2 font-semibold">
              باقي <Num>{journey.left}</Num> حصة
              {journey.weeksLeft > 0 && (
                <>
                  {' '}
                  · <Num>{journey.weeksLeft}</Num> {journey.weeksLeft === 1 ? 'أسبوع' : 'أسابيع'} وتخلصين الـ<Num>12</Num>
                </>
              )}
            </p>
            <p className="text-pink-ink">{journey.line}</p>
          </>
        )}
        {s.status === 'done' && next && !journey.finished && (
          <p className="mt-1 text-muted">
            {journey.leftThisWeek > 0 ? (
              <>
                باقي هالأسبوع <Num>{journey.leftThisWeek}</Num> {journey.leftThisWeek === 1 ? 'حصة' : 'حصص'} ·{' '}
              </>
            ) : null}
            الجاية{' '}
            <span className="font-semibold text-navy">
              {DAYS[next.dayId].ordinalAr} — {DAYS[next.dayId].nameAr}
            </span>{' '}
            💗
          </p>
        )}
      </Card>

      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <Stat value={String(sets.length)} label="جولة" duo="dumbbell" tone="pink" />
        <Stat value={String(minutes)} label="دقيقة" duo="timer" tone="blue" />
        <Stat value={String(prs.length)} label="رقم جديد" duo="trophy" tone="sun" />
      </div>
      {peak && (
        <div className={peak.kind === 'pr' ? 'glow-border mt-4' : 'mt-4'}>
          <Card className="text-center" aria-label="لحظة اليوم">
            <p className="text-caption font-semibold text-muted">لحظة اليوم</p>
            <p className="peak-burst mx-auto mt-1 inline-flex items-center gap-2 text-heading">
              <DuoIcon
                name={peak.kind === 'pr' ? 'trophy' : 'muscle'}
                tone={peak.kind === 'pr' ? 'sun' : 'pink'}
                size={30}
                className="text-navy"
              />
              {getExercise(peak.exerciseId).nameAr}
            </p>
            <p className="mt-1">
              <KgReps className="text-title font-bold" kg={fmtKg(peak.weight)} reps={peak.reps} />
            </p>
            <p className="text-pink-ink">{peak.kind === 'pr' ? 'أعلى رقم لك هالمرة — قوتك تزيد!' : 'أثقل جولة لك اليوم — شغل نظيف.'}</p>
          </Card>
        </div>
      )}
      {volume > 0 && (
        <Card className="hero-glow mt-4 text-center">
          <p className="text-caption font-semibold text-muted">مجموع اللي رفعتيه اليوم</p>
          <p>
            <Num className="text-display">
              <CountUp value={volume} group duration={1100} />
            </Num>{' '}
            <span className="text-heading">كجم</span>
          </p>
          {compare && <p className="font-semibold text-pink-ink">يعني {compare}</p>}
          {prevVolume > 0 && !s.light && (
            <p className="mt-1 text-caption text-muted" data-testid="vs-last">
              {volume >= prevVolume * 1.02
                ? `↑ ${Math.round((volume / prevVolume - 1) * 100)}% عن آخر مرة سويتي فيها هالتمرين`
                : volume >= prevVolume * 0.95
                  ? 'نفس مستواك المرة الماضية تقريبًا — ثبات حلو'
                  : 'أخف شوي من المرة الماضية — عادي، الجسم يتذبذب'}
            </p>
          )}
        </Card>
      )}

      {newBadges.length > 0 && (
        <section className="mt-4" aria-live="polite">
          <h2 className="mb-2 text-center text-heading">{newBadges.length > 1 ? 'إنجازات جديدة!' : 'إنجاز جديد!'}</h2>
          <ul className={newBadges.length > 1 ? 'grid grid-cols-2 gap-3' : 'mx-auto max-w-[220px]'}>
            {newBadges.map((b) => (
              <li key={b.a.id} className="anim-cheer">
                <AchievementTile a={b.a} unlocked current={b.current} target={b.target} size="lg" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {cardioDone > 0 && (
        <p className="mt-3 text-center text-muted">
          + كارديو <Num>{cardioDone}</Num> د
        </p>
      )}

      {prs.length > 0 && (
        <Card className="mt-4">
          <h2 className="mb-2 flex items-center gap-2 text-heading">
            <DuoIcon name="trophy" tone="sun" size={28} className="text-navy" /> أرقامك الجديدة
          </h2>
          <ul className="space-y-1">
            {prs.map((p) => (
              <li key={p.id} className="flex justify-between gap-2">
                <span>{getExercise(p.exerciseId).nameAr}</span>
                <KgReps className="font-semibold" kg={fmtKg(p.weight)} reps={p.reps} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      {ready.length > 0 && (
        <div data-testid="ready-to-raise">
          <Card className="mt-4">
            <h2 className="mb-2 flex items-center gap-2 text-heading">
              <DuoIcon name="sparkle" tone="pink" size={28} className="text-navy" /> جاهزة ترفعين الوزن
            </h2>
            <ul className="space-y-2">
              {ready.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-pink-100 px-3 py-2 text-caption font-semibold"
                >
                  <span>{getExercise(r.id).nameAr}</span>
                  <Num>{fmtKg(r.weight)} كجم</Num>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-caption text-muted">أداءك كان قوي. جرّبي هالوزن المرة الجاية، واقتراح بس: تقدرين تغيّرينه.</p>
          </Card>
        </div>
      )}

      {firstTimes.length > 0 && (
        <Card className="mt-4">
          <h2 className="mb-2 flex items-center gap-2 text-heading">
            <DuoIcon name="sparkle" tone="blue" size={28} className="text-navy" /> أول مرة على جهاز جديد
          </h2>
          <ul className="flex flex-wrap gap-2">
            {firstTimes.map((e) => {
              const ex = getExercise(e);
              return (
                <li key={e} className="flex items-center gap-2 rounded-full bg-blue-100 py-1 pe-3 ps-1">
                  <ExerciseMedia id={ex.id} name={ex.illustration} className="h-8 w-12 rounded-full" />
                  <Badge tone="blue" className="bg-transparent px-0">
                    {ex.nameAr}
                  </Badge>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <div className="flex-1" />
      <div className="safe-bottom mt-3 space-y-2">
        {pendingCardio ? (
          <>
            <Button size="lg" block iconEnd="next" onClick={() => nav('/cardio')}>
              <T>{`يلا الكارديو${post ? ` (${post.minutes} د)` : ''}`}</T>
            </Button>
            <Button variant="ghost" block onClick={() => nav('/')}>
              بعدين
            </Button>
          </>
        ) : (
          <Button size="lg" block onClick={() => nav('/')}>
            رجوع لليوم
          </Button>
        )}
        <Button
          variant="ghost"
          block
          icon="trash"
          onClick={() =>
            void deleteSession(s.id).then((snap) => {
              nav('/');
              if (snap)
                toast({
                  message: 'حذفنا التمرين',
                  icon: 'trash',
                  actionLabel: 'تراجعي',
                  durationMs: 8000,
                  onAction: () => void restoreSession(snap),
                });
            })
          }
        >
          احذفي هالتمرين (كان تجربة)
        </Button>
      </div>
    </main>
  );
}

function Stat({ value, label, duo, tone }: { value: string; label: string; duo: DuoName; tone: DuoTone }) {
  return (
    <div className="rounded-xl bg-surface p-3 shadow-soft">
      <DuoIcon name={duo} tone={tone} size={26} className="mx-auto text-navy" />
      <p className="num text-display">{value}</p>
      <p className="text-caption text-muted">{label}</p>
    </div>
  );
}

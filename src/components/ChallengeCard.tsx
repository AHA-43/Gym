import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { updateSettings } from '../db/repo';
import { db } from '../db/schema';
import { challengeFor, challengeProgress } from '../logic/challenges';
import { addDays } from '../logic/dates';
import { Confetti } from './motivation';
import { Card, Num } from './ui';
import { DuoIcon } from './DuoIcon';

/** «تحدي الأسبوع» — one light, fun goal per week; celebrates once when done. */
export function ChallengeCard({ weekStart }: { weekStart: string }) {
  const c = challengeFor(weekStart);
  const data = useLiveQuery(async () => {
    const end = addDays(weekStart, 6);
    const [habits, sessions, sets, settings] = await Promise.all([
      db.habits.where('date').between(weekStart, end, true, true).toArray(),
      db.sessions.where('date').between(weekStart, end, true, true).toArray(),
      db.sets.where('date').between(weekStart, end, true, true).toArray(),
      db.settings.get('app'),
    ]);
    const done = sessions.filter((s) => s.status === 'done');
    const pr = challengeProgress(c, {
      days: habits.map((h) => ({
        waterOk: !!h.water || (h.waterCups ?? 0) >= 8,
        steps: h.steps ?? 0,
        protein: !!h.protein,
        sleep: !!h.sleep,
      })),
      trainingDays: new Set(done.map((s) => s.dayId)).size,
      prs: sets.filter((s) => s.kind === 'work' && s.isPR).length,
    });
    return { ...pr, seen: (settings?.seenBadges ?? []).includes(`challenge:${weekStart}`), seenAll: settings?.seenBadges ?? [] };
  }, [weekStart, c.id]);
  const [party, setParty] = useState(false);
  useEffect(() => {
    if (data?.done && !data.seen) {
      setParty(true);
      void updateSettings({ seenBadges: [...data.seenAll, `challenge:${weekStart}`] });
    }
  }, [data, weekStart]);
  if (!data) return null;
  const pct = Math.round((data.current / c.target) * 100);
  return (
    <Card className={data.done ? 'hero-glow' : ''}>
      {party && <Confetti pieces={30} />}
      <div className="flex items-start gap-3">
        <span className="duo-tile inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-pink-100 text-navy">
          <DuoIcon name={c.icon} tone="sun" size={30} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-caption font-semibold text-pink-ink">تحدي الأسبوع</p>
          <p className="text-heading">{c.title}</p>
          <p className="text-muted">{c.goal}</p>
        </div>
      </div>
      <div className="mt-3" role="img" aria-label={`${data.current} من ${c.target}`}>
        <div className="h-3 overflow-hidden rounded-full bg-pink-100">
          <div className="journey-fill fill-grow h-full rounded-full transition-all duration-slow" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-1 text-caption text-muted">
          {data.done ? (
            <span className="font-semibold text-success">خلصتي التحدي! فخورين فيك</span>
          ) : (
            <>
              <Num>{data.current}</Num> من <Num>{c.target}</Num> — باقي <Num>{c.target - data.current}</Num> وتفوزين
            </>
          )}
        </p>
      </div>
    </Card>
  );
}

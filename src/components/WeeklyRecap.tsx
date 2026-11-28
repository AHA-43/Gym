import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { addDays, formatDayMonthAr } from '../logic/dates';
import { weeklyRecap } from '../logic/recap';
import { Card, Num } from './ui';

/** «ملخص أسبوعك» — celebrates the week's effort. */
export function WeeklyRecap({ weekStart, title }: { weekStart: string; title: string }) {
  const r = useLiveQuery(async () => {
    const end = addDays(weekStart, 6);
    const [sessions, sets, habits] = await Promise.all([
      db.sessions.where('date').between(weekStart, end, true, true).toArray(),
      db.sets.where('date').between(weekStart, end, true, true).toArray(),
      db.habits.where('date').between(weekStart, end, true, true).toArray(),
    ]);
    const done = sessions.filter((s) => s.status === 'done');
    const trained = new Set(done.map((s) => s.date));
    return weeklyRecap({
      weekStart,
      doneSessions: done.map((s) => ({
        date: s.date,
        dayId: s.dayId,
        cardioMinutes: s.blocks.reduce((a, b) => a + (b.type === 'cardio' && b.done ? (b.minutes ?? 0) : 0), 0),
      })),
      workSets: sets.filter((s) => s.kind === 'work'),
      habits: habits.map((h) => {
        const waterOk = !!h.water || (h.waterCups ?? 0) >= 8;
        return {
          date: h.date,
          waterOk,
          steps: h.steps ?? 0,
          perfect: (!!h.training || trained.has(h.date)) && !!h.protein && (h.steps ?? 0) >= 8000 && waterOk && !!h.sleep,
        };
      }),
    });
  }, [weekStart]);
  if (!r) return null;
  const stats: [string, string][] = [
    [String(r.trainingDays) + '/4', 'أيام تمرين'],
    [r.volumeKg.toLocaleString('en-US'), 'كجم رفعتيها'],
    [String(r.prs), 'رقم جديد'],
    [String(r.cardioMinutes), 'دقيقة كارديو'],
    [String(r.waterDays), 'أيام موية كاملة'],
    [r.steps.toLocaleString('en-US'), 'خطوة'],
  ];
  return (
    <Card className="hero-glow">
      <p className="text-caption font-semibold text-muted">
        {title} · {formatDayMonthAr(weekStart)} – {formatDayMonthAr(addDays(weekStart, 6))}
      </p>
      <p className="mt-1 text-heading">
        <span aria-hidden="true">{r.emoji}</span> {r.headline}
      </p>
      <ul className="mt-3 grid grid-cols-3 gap-2">
        {stats.map(([v, l]) => (
          <li key={l} className="rounded-xl bg-surface/85 p-2 text-center shadow-soft">
            <Num className="block text-heading font-bold">{v}</Num>
            <span className="text-caption text-muted">{l}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

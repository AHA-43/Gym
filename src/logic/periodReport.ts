import { addDays, daysBetween } from './dates';
import { movingAverage, type PredictiveData } from './predictiveCoachEngine';

/** Flexible consistency: no fixed weekdays, a "good week" is ≥3 of 4 sessions, a "kept-going week" is ≥1. */
export interface Adherence {
  weeks: { weekStart: string; sessions: number }[];
  goodWeeks: number;
  keptGoingWeeks: number;
  /** Consecutive most-recent weeks with ≥1 session (a missed week does NOT erase earlier progress). */
  activeStreak: number;
  lineAr: string;
}

export function adherence(sessionDates: readonly string[], today: string, nWeeks = 8): Adherence {
  const weeks: Adherence['weeks'] = [];
  for (let i = nWeeks - 1; i >= 0; i--) {
    const start = addDays(today, -7 * (i + 1) + 1);
    const end = addDays(today, -7 * i);
    weeks.push({ weekStart: start, sessions: sessionDates.filter((d) => d >= start && d <= end).length });
  }
  const goodWeeks = weeks.filter((w) => w.sessions >= 3).length;
  const keptGoingWeeks = weeks.filter((w) => w.sessions >= 1).length;
  let activeStreak = 0;
  for (let i = weeks.length - 1; i >= 0 && weeks[i]!.sessions >= 1; i--) activeStreak++;
  const lineAr =
    keptGoingWeeks === 0
      ? 'نبدأ من جديد وقت ما تبين — كل حصة تحسب.'
      : goodWeeks >= nWeeks * 0.75
        ? `ثبات ممتاز: ${goodWeeks} من ${nWeeks} أسابيع كاملة تقريبًا.`
        : `رجعتي ${keptGoingWeeks} من ${nWeeks} أسابيع، منها ${goodWeeks} كاملة — الاستمرار أهم من الكمال.`;
  return { weeks, goodWeeks, keptGoingWeeks, activeStreak, lineAr };
}

export interface MonthlyReport {
  days: number;
  sessions: number;
  prevSessions: number;
  volumeKg: number;
  prevVolumeKg: number;
  prs: number;
  weightChangeKg?: number;
  daysLogged: number;
  avgKcal?: number;
  avgProteinG?: number;
  headlineAr: string;
}

const volume = (sets: PredictiveData['sets']) => sets.reduce((a, s) => a + s.weight * s.reps, 0);

export function monthlyReport(data: PredictiveData, today: string, days = 30): MonthlyReport {
  const from = addDays(today, -days);
  const prevFrom = addDays(today, -2 * days);
  const sess = data.sessions.filter((s) => !s.manual && s.date >= from && s.date < today);
  const prev = data.sessions.filter((s) => !s.manual && s.date >= prevFrom && s.date < from);
  const ids = new Set(sess.map((s) => s.id));
  const prevIds = new Set(prev.map((s) => s.id));
  const sets = data.sets.filter((s) => ids.has(s.sessionId));
  const prevSets = data.sets.filter((s) => prevIds.has(s.sessionId));
  const hab = data.habits.filter((h) => h.date >= from && h.date < today);
  const kcal = hab.filter((h) => h.kcal).map((h) => h.kcal!);
  const prot = hab.filter((h) => h.proteinG).map((h) => h.proteinG!);
  const avg = (a: number[]) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : undefined);
  const weights = data.habits.filter((h) => h.weightKg).map((h) => ({ date: h.date, kg: h.weightKg! }));
  const now = movingAverage(weights, addDays(today, -1), addDays(today, -1)).at(-1);
  const before = movingAverage(weights, addDays(from, -1), addDays(from, -1)).at(-1);
  const weightChangeKg =
    now && before && daysBetween(before.date, now.date) >= days - 5 ? Math.round((now.kg - before.kg) * 10) / 10 : undefined;
  const volumeKg = Math.round(volume(sets));
  const prevVolumeKg = Math.round(volume(prevSets));
  const headlineAr =
    sess.length === 0
      ? 'ما سجلتي حصص هالشهر — نبدأ من جديد وقت ما تبين.'
      : prevVolumeKg > 0 && volumeKg > prevVolumeKg * 1.05
        ? `شهر أقوى: رفعتي ${Math.round((volumeKg / prevVolumeKg - 1) * 100)}% أكثر من الشهر اللي قبله.`
        : prevVolumeKg > 0 && volumeKg < prevVolumeKg * 0.9
          ? 'شهر أخف من اللي قبله — عادي، المهم إنك رجعتي.'
          : `${sess.length} حصص هالشهر وبنفس المستوى تقريبًا — ثبات حلو.`;
  return {
    days,
    sessions: sess.length,
    prevSessions: prev.length,
    volumeKg,
    prevVolumeKg,
    prs: sets.filter((s) => s.isPR).length,
    weightChangeKg,
    daysLogged: kcal.length,
    avgKcal: avg(kcal),
    avgProteinG: avg(prot),
    headlineAr,
  };
}

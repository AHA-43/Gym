import { findExercise } from '../data/exercises';
import { MEV, MUSCLE_AR, type MuscleId } from '../data/muscles';
import type { Brief } from '../../api/_lib/aiSchemas';
import { muscleVolume } from './adaptiveEngine';
import { addDays, daysBetween } from './dates';
import { exerciseRecords, movingAverage, stallForecast, type PredictiveData } from './predictiveCoachEngine';

/** Numbers only. This is the whole payload the optional AI layer ever sees (no name, no ids). */
export interface WeeklySummary {
  week: number;
  sessionsDone: number;
  sessionsPlanned: number;
  prs: string[];
  /** Biggest estimated-strength gain this week vs her previous session of that exercise. */
  topGain?: { name: string; pct: number };
  musclesUnderMev: string[];
  nutritionDaysLogged: number;
  avgKcal?: number;
  avgProteinG?: number;
  weightMaChangeKg?: number;
  fatigueWarnings: string[];
}

export const BRIEF_DAYS = 7;

export function summarizeWeek(data: PredictiveData, today: string, week: number): WeeklySummary {
  const from = addDays(today, -BRIEF_DAYS);
  const inWin = (d: string) => d >= from && d < today;
  const sess = data.sessions.filter((s) => inWin(s.date) && !s.manual);
  const ids = new Set(sess.map((s) => s.id));
  const sets = data.sets.filter((s) => ids.has(s.sessionId));
  const prs = [...new Set(sets.filter((s) => s.isPR).map((s) => findExercise(s.exerciseId)?.nameAr ?? s.exerciseId))].slice(0, 3);

  let topGain: WeeklySummary['topGain'];
  for (const [id, recs] of exerciseRecords(data)) {
    const good = recs.filter((r) => !r.excluded);
    const last = good.at(-1);
    const prev = good.at(-2);
    if (!last || !prev || !inWin(last.date)) continue;
    const pct = Math.round((last.e1rm / prev.e1rm - 1) * 100);
    if (pct >= 2 && (!topGain || pct > topGain.pct)) topGain = { name: findExercise(id)?.nameAr ?? id, pct };
  }

  const vol = muscleVolume(sets);
  const musclesUnderMev =
    sess.length >= 3 ? (Object.keys(MEV) as MuscleId[]).filter((m) => (vol[m] ?? 0) < MEV[m]).map((m) => MUSCLE_AR[m]) : [];

  const hab = data.habits.filter((h) => inWin(h.date));
  const kcals = hab.filter((h) => h.kcal).map((h) => h.kcal!);
  const prot = hab.filter((h) => h.proteinG).map((h) => h.proteinG!);
  const avg = (a: number[]) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : undefined);
  const weights = data.habits.filter((h) => h.weightKg).map((h) => ({ date: h.date, kg: h.weightKg! }));
  const now = movingAverage(weights, addDays(today, -1), addDays(today, -1)).at(-1);
  const before = movingAverage(weights, addDays(today, -8), addDays(today, -8)).at(-1);

  return {
    week,
    sessionsDone: sess.length,
    sessionsPlanned: 4,
    prs,
    topGain,
    musclesUnderMev,
    nutritionDaysLogged: kcals.length,
    avgKcal: avg(kcals),
    avgProteinG: avg(prot),
    weightMaChangeKg: now && before && daysBetween(before.date, now.date) >= 6 ? Math.round((now.kg - before.kg) * 10) / 10 : undefined,
    fatigueWarnings: stallForecast(exerciseRecords(data))
      .slice(0, 2)
      .map((f) => f.nameAr),
  };
}

/** The offline brief: same three points as the AI one, composed from the summary by fixed rules. */
export function localBrief(s: WeeklySummary): Brief {
  const wins: string[] = [];
  if (s.sessionsDone > 0) wins.push(`خلصتي ${s.sessionsDone} من ${s.sessionsPlanned} حصص هالأسبوع`);
  if (s.prs.length) wins.push(`رقم جديد في ${s.prs.join(' و')}`);
  if (s.topGain) wins.push(`أكبر تحسّن: ${s.topGain.name} (قوتك التقديرية +${s.topGain.pct}%)`);
  if (s.weightMaChangeKg !== undefined && Math.abs(s.weightMaChangeKg) >= 0.1)
    wins.push(`متوسط وزنك تغيّر ${s.weightMaChangeKg > 0 ? '+' : ''}${s.weightMaChangeKg} كجم`);

  let fixes: string;
  if (s.fatigueWarnings.length) fixes = `${s.fatigueWarnings.join(' و')}: جهدك يرتفع وقوتك ما تزيد، وهذي إشارة تعب بدري.`;
  else if (s.musclesUnderMev.length) fixes = `حجم ${s.musclesUnderMev.slice(0, 2).join(' و')} هالأسبوع أقل من الحد الأدنى المفيد.`;
  else if (s.nutritionDaysLogged < 4 && s.sessionsDone > 0)
    fixes = `سجّلتي سعراتك ${s.nutritionDaysLogged} أيام بس، وبدون تسجيل ما أقدر أضبط لك الأكل بدقة.`;
  else fixes = 'ما فيه شي يحتاج تعديل هالأسبوع، كملي على نفس النمط.';

  let decision: string;
  if (s.sessionsDone === 0) decision = 'القرار الوحيد للأسبوع الجاي: ابدئي بحصة وحدة خفيفة، وأي يوم يناسبك.';
  else if (s.fatigueWarnings.length) decision = 'خففي جولة وحدة من التمرين اللي تعب أول، وخلي جودة الباقي عالية.';
  else if (s.musclesUnderMev.length) decision = `أضيفي جولة وحدة لـ${s.musclesUnderMev[0]} بالحصة اللي تدربينها.`;
  else if (s.nutritionDaysLogged < 4 && s.sessionsDone > 0) decision = 'سجّلي سعراتك 4 أيام على الأقل، يكفي تسجيل خفيف.';
  else decision = 'ارفعي الوزن في أي تمرين كملتي فيه أعلى عدد بجهد مريح.';

  return { wins: wins.length ? wins.join('، ') + '.' : 'رجعتي وهذا أهم شي، التمرين يبني من الاستمرار.', fixes, decision };
}

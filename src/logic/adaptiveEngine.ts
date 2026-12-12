/**
 * «محرك خطتي الذكي»: closed-loop coaching. Pure functions over her own data; every rule returns a
 * recommendation with a one-tap decision (never a silent number). Thresholds follow the brief.
 *
 * Effort mapping (the app asks «كم تقدرين زيادة؟»): '3+' ≈ RIR ≥ 2, '1-2' ≈ RIR 1–2, '0' ≈ RIR 0.
 */
import { MAV_HIGH, MEV, MUSCLE_AR, EXERCISE_MUSCLES, type MuscleId } from '../data/muscles';
import type { RepRange } from '../data/types';
import { daysBetween, type ISODate } from './dates';
import { fmtKg, hitTop, roundDown, topWeight, type SessionPerf } from './progression';

export type RecKind = 'progress' | 'plateau' | 'calories' | 'deload' | 'recovery' | 'volume' | 'mobility' | 'forecast' | 'pattern' | 'sfr';

/** What «تطبيق» does. Applying never changes history, only what happens next. */
export type RecAction =
  | { type: 'weight'; exerciseId: string; weight: number; reps: number }
  | { type: 'extra-set'; exerciseId: string }
  | { type: 'trim-set'; exerciseId: string }
  | { type: 'swap'; exerciseId: string }
  | { type: 'kcal'; delta: number }
  | { type: 'deload'; week: number }
  | { type: 'zone2' }
  | { type: 'goto'; to: string };

export interface Rec {
  id: string;
  kind: RecKind;
  /** Higher = shown first. */
  priority: number;
  title: string;
  body: string;
  actionLabel: string;
  action: RecAction;
  exerciseId?: string;
  /** Explainability (filled by the coordinator): what it is based on, in plain Arabic. */
  why?: string;
  /** Descriptive only — never a probability. */
  confidence?: 'low' | 'medium' | 'high';
  domain?: 'safety' | 'recovery' | 'finish' | 'progression' | 'nutrition' | 'motivation';
}

const isEasy = (s: SessionPerf) =>
  s.sets.length > 0 && s.sets.some((x) => x.effort) && s.sets.filter((x) => x.effort).every((x) => x.effort === '3+');
const isHard = (s: SessionPerf) => {
  const e = s.sets.filter((x) => x.effort);
  return e.length > 0 && (e.some((x) => x.effort === '0') || e.filter((x) => x.effort === '1-2').length * 2 >= e.length);
};

function repsAtTop(s: SessionPerf): number {
  const w = topWeight(s);
  return s.sets.filter((x) => x.weight === w).reduce((a, x) => a + x.reps, 0);
}

/* ───────── 1. Auto double-progression ───────── */

export interface ExerciseInput {
  exerciseId: string;
  /** Oldest → newest, working sets of THIS machine/exercise only (alternatives never mix). */
  history: readonly SessionPerf[];
  stepKg: number;
  nextRange: RepRange;
  machineMinJumpKg?: number;
  hasAlternative: boolean;
  /** Weekly sets of the muscle this exercise trains (for the «add a set» decision). */
  muscleWeeklySets?: number;
  nameAr: string;
}

export function autoProgression(i: ExerciseInput): Rec | null {
  const counting = i.history.filter((s) => !s.excluded && s.sets.length > 0);
  const last = counting.at(-1);
  if (!last || last !== i.history.filter((s) => s.sets.length > 0).at(-1)) return null; // a light/pain session came after
  if (!hitTop(last) || !last.sets.every((x) => x.effort === '3+')) return null;
  const inc = Math.max(i.stepKg, i.machineMinJumpKg ?? 0);
  const weight = topWeight(last) + inc;
  return {
    id: `progress:${i.exerciseId}`,
    kind: 'progress',
    priority: 70,
    exerciseId: i.exerciseId,
    title: `ترقية ذكية جاهزة: +${fmtKg(inc)} كجم`,
    body: `${i.nameAr}: كمّلتي أعلى عدد بكل الجولات وكان مريح. جربي ${fmtKg(weight)} كجم وابدئي من ${i.nextRange[0]} تكرار.`,
    actionLabel: 'تطبيق الوزن المقترح',
    action: { type: 'weight', exerciseId: i.exerciseId, weight, reps: i.nextRange[0] },
  };
}

/* ───────── 2. Plateau detector ───────── */

export const MAV_LOW = 12;

export function plateau(i: ExerciseInput): Rec | null {
  const counting = i.history.filter((s) => !s.excluded && s.sets.length > 0);
  if (counting.length < 2) return null;
  const n = counting.length >= 3 && sameAsFirst(counting.slice(-3)) ? 3 : 2;
  const win = counting.slice(-n);
  if (!sameAsFirst(win)) return null;
  const last = win.at(-1)!;
  const w = topWeight(last);
  const id = `plateau:${i.exerciseId}`;
  if (isEasy(last)) {
    return {
      id,
      kind: 'plateau',
      priority: 65,
      exerciseId: i.exerciseId,
      title: 'ثبات وجهدك مريح',
      body: `${i.nameAr}: بقيتي على ${fmtKg(w)} كجم ${n === 3 ? '3 حصص' : 'حصتين'} وجهدك ما زال مريحًا (باقي 2 أو أكثر). جاهزة ترفعين الوزن إلى ${fmtKg(w + i.stepKg)} كجم، أو تزيدين تكرارين.`,
      actionLabel: `ارفعي إلى ${fmtKg(w + i.stepKg)} كجم`,
      action: { type: 'weight', exerciseId: i.exerciseId, weight: w + i.stepKg, reps: i.nextRange[0] },
    };
  }
  if (isHard(last)) {
    const why = `${i.nameAr}: ${n === 3 ? '3 حصص' : 'حصتين'} على ${fmtKg(w)} كجم بأقصى جهد، وهذا ثبات حقيقي.`;
    if (i.muscleWeeklySets !== undefined && i.muscleWeeklySets < MAV_LOW) {
      return {
        id,
        kind: 'plateau',
        priority: 62,
        exerciseId: i.exerciseId,
        title: 'ثبات عند أقصى جهد',
        body: `${why} حجم هالعضلة (${i.muscleWeeklySets} جولات بالأسبوع) أقل من المثالي، فنضيف جولة عمل وحدة.`,
        actionLabel: 'أضيفي جولة للتمرين الجاي',
        action: { type: 'extra-set', exerciseId: i.exerciseId },
      };
    }
    if (i.hasAlternative) {
      return {
        id,
        kind: 'plateau',
        priority: 62,
        exerciseId: i.exerciseId,
        title: 'ثبات عند أقصى جهد',
        body: `${why} غيّري الجهاز لبديل مكافئ يعطي العضلة محفز جديد.`,
        actionLabel: 'بدّليه بالتمرين الجاي',
        action: { type: 'swap', exerciseId: i.exerciseId },
      };
    }
    const relief = Math.max(2.5, roundDown(w * 0.9, 0.5));
    return {
      id,
      kind: 'plateau',
      priority: 62,
      exerciseId: i.exerciseId,
      title: 'ثبات عند أقصى جهد',
      body: `${why} خففي الحمل مؤقتًا (${fmtKg(relief)} كجم) وابني من جديد.`,
      actionLabel: `خففي إلى ${fmtKg(relief)} كجم`,
      action: { type: 'weight', exerciseId: i.exerciseId, weight: relief, reps: i.nextRange[1] },
    };
  }
  return null; // effort not recorded: nothing honest to decide
}

/** From the first session of the window on, no better weight and no more reps. */
function sameAsFirst(win: readonly SessionPerf[]): boolean {
  const f = win[0]!;
  return win.slice(1).every((s) => topWeight(s) === topWeight(f) && repsAtTop(s) <= repsAtTop(f));
}

/* ───────── 3. Adaptive TDEE ───────── */

export type Goal = 'cut' | 'bulk' | 'maintain';
export const GOAL_AR: Record<Goal, string> = { cut: 'تنشيف', bulk: 'تضخيم', maintain: 'ثبات' };

export interface CalorieInput {
  goal: Goal;
  today: ISODate;
  weights: readonly { date: ISODate; kg: number }[];
  /** Days (of the last 14) with calories logged. */
  kcalLoggedDays: number;
  target?: number;
}

export interface WeeklyTrend {
  /** Mean of the last 7 days / mean of the 7 before, minus 1, in %. */
  pct: number;
  recentAvg: number;
  previousAvg: number;
}

/** 7-day moving average now vs a week ago. Needs ≥ 4 readings in the 14 days and some in each week. */
export function weeklyTrend(weights: readonly { date: ISODate; kg: number }[], today: ISODate): WeeklyTrend | null {
  const recent = weights.filter((w) => daysBetween(w.date, today) >= 0 && daysBetween(w.date, today) < 7);
  const prev = weights.filter((w) => daysBetween(w.date, today) >= 7 && daysBetween(w.date, today) < 14);
  if (recent.length + prev.length < 4 || recent.length < 2 || prev.length < 2) return null;
  const avg = (a: typeof recent) => a.reduce((s, x) => s + x.kg, 0) / a.length;
  const r = avg(recent);
  const p = avg(prev);
  return { pct: ((r - p) / p) * 100, recentAvg: r, previousAvg: p };
}

export const MIN_KCAL_ADHERENCE = 0.7;

export function calorieAdvice(i: CalorieInput): Rec | null {
  const t = weeklyTrend(i.weights, i.today);
  if (!t || i.kcalLoggedDays / 14 < MIN_KCAL_ADHERENCE) return null;
  const pct = t.pct;
  const p = `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`;
  const mk = (id: string, title: string, body: string, delta: number | null, label: string): Rec => ({
    id: `calories:${id}`,
    kind: 'calories',
    priority: 60,
    title,
    body,
    actionLabel: label,
    action: delta === null ? { type: 'goto', to: '/habits' } : { type: 'kcal', delta },
  });
  if (i.goal === 'bulk') {
    if (pct < 0.15)
      return mk(
        'bulk-up',
        'الوزن ثابت وهدفك تضخيم',
        `متوسط وزنك تغيّر ${p} بالأسبوع (أقل من +0.15%). ارفعي 150–200 سعرة، من الكربوهيدرات.`,
        175,
        'اعتماد الهدف الجديد (+175)',
      );
    if (pct > 0.5)
      return mk(
        'bulk-down',
        'الوزن يزيد أسرع من اللازم',
        `متوسط وزنك تغيّر ${p} بالأسبوع (أكثر من +0.5%). خففي الفائض 150 سعرة عشان تزيدين عضل أكثر من دهون.`,
        -150,
        'اعتماد الهدف الجديد (−150)',
      );
  }
  if (i.goal === 'cut') {
    if (pct > -0.2)
      return mk(
        'cut-stall',
        'الوزن ثابت وهدفك تنشيف',
        `متوسط وزنك تغيّر ${p} بالأسبوع (النزول أقل من 0.2%). اخفضي 150 سعرة، أو زيدي خطواتك اليومية.`,
        -150,
        'اعتماد الهدف الجديد (−150)',
      );
    if (pct < -1)
      return mk(
        'cut-fast',
        'النزول سريع، احمي عضلك',
        `متوسط وزنك تغيّر ${p} بالأسبوع (أسرع من −1%). النزول السريع يأكل العضل، فارفعي 150 سعرة.`,
        150,
        'اعتماد الهدف الجديد (+150)',
      );
  }
  if (i.goal === 'maintain' && Math.abs(pct) > 0.5) {
    const up = pct > 0;
    return mk(
      'maintain-drift',
      'وزنك طلع عن الثبات',
      `متوسط وزنك تغيّر ${p} بالأسبوع (أكثر من ±0.5%). ${up ? 'خففي' : 'زيدي'} 150 سعرة ترجعك للثبات.`,
      up ? -150 : 150,
      `اعتماد الهدف الجديد (${up ? '−' : '+'}150)`,
    );
  }
  return null;
}

/* ───────── 4. Smart deload ───────── */

export interface DeloadInput {
  week: number;
  /** The program week of the last deload she took (none yet → counted from week 0). */
  lastDeloadWeek?: number;
  activeDeloadWeek?: number;
  /** Per exercise: volume in its previous session and its latest one (weight × reps). */
  volumes: readonly { exerciseId: string; prev: number; last: number }[];
  /** Days (last 7) with a pain event or a low-energy check-in. */
  strainDays7: number;
}

export const DELOAD_DECLINE = 0.95;

export function deloadAdvice(i: DeloadInput): Rec | null {
  if (i.activeDeloadWeek === i.week || i.week > 12) return null;
  const declines = i.volumes.filter((v) => v.prev > 0 && v.last < v.prev * DELOAD_DECLINE).length;
  const weeksOn = i.week - (i.lastDeloadWeek ?? 0);
  let why: string | null = null;
  if (declines >= 3) why = `تراجع حجم ${declines} تمارين عن الحصة اللي قبلها`;
  else if (i.strainDays7 >= 2) why = 'سجلتي ألم أو طاقة قليلة مرتين هالأسبوع';
  else if (weeksOn >= 6) why = `${weeksOn} أسابيع تدرّج متواصل`;
  if (!why) return null;
  return {
    id: 'deload',
    kind: 'deload',
    priority: 90,
    title: 'وقت أسبوع تخفيف الحمل',
    body: `${why}. هالأسبوع نقلل الجولات 40%، وتثبتين الأوزان وتخلين 3–4 تكرارات باقية، وبعدها يرجع الجدول لوحده.`,
    actionLabel: 'فعّلي أسبوع التخفيف',
    action: { type: 'deload', week: i.week },
  };
}

/** Sets in a deload week: about 40% fewer, never below 1. */
export function deloadSets(sets: number): number {
  return Math.max(1, Math.round(sets * 0.6));
}

/* ───────── 5. Recovery & interference guard ───────── */

export interface RecoveryInput {
  nowMs: number;
  /** Finished sessions with the number of leg sets in each. */
  sessions: readonly { finishedAt?: number; date: ISODate; legSets: number }[];
  today: ISODate;
  /** High-intensity (interval) cardio sessions in the last 7 days. */
  hiitCardio7: number;
  /** Leg work sets in the last 7 days. */
  legSets7: number;
  cardioNext: boolean;
}

export const HEAVY_LEG_SETS = 6;

export function recoveryGuard(i: RecoveryInput): Rec | null {
  if (!i.cardioNext) return null;
  const heavy24 = i.sessions.some(
    (s) =>
      s.legSets >= HEAVY_LEG_SETS && s.finishedAt !== undefined && i.nowMs - s.finishedAt >= 0 && i.nowMs - s.finishedAt <= 24 * 3_600_000,
  );
  const piled = i.legSets7 >= 3 * HEAVY_LEG_SETS && i.hiitCardio7 >= 2;
  if (!heavy24 && !piled) return null;
  return {
    id: 'recovery',
    kind: 'recovery',
    priority: 80,
    title: 'كارديو اليوم خليه خفيف',
    body: heavy24
      ? 'تمرنتي أرجل ثقيل قبل أقل من يوم. خلي كارديو اليوم مشي خفيف (Zone 2، تقدرين تتكلمين فيه) يحمي مفاصلك ويخلي عضلك يتعافى.'
      : 'حجم الأرجل مرتفع وعندك أكثر من كارديو متقطع هالأسبوع. خلي كارديو اليوم خفيف (Zone 2) عشان التعافي.',
    actionLabel: 'خلّيه خفيف (Zone 2)',
    action: { type: 'zone2' },
  };
}

/* ───────── 6. Volume & mobility radar ───────── */

export type MuscleVolume = Partial<Record<MuscleId, number>>;

/** Weekly sets per muscle: primary = 1.0, helper = 0.5. */
export function muscleVolume(sets: readonly { exerciseId: string }[]): MuscleVolume {
  const v: Record<string, number> = {};
  for (const s of sets) {
    const m = EXERCISE_MUSCLES[s.exerciseId];
    if (!m) continue;
    for (const p of m.primary) v[p] = (v[p] ?? 0) + 1;
    for (const h of m.helpers ?? []) v[h] = (v[h] ?? 0) + 0.5;
  }
  return v as MuscleVolume;
}

export interface RadarInput {
  today: ISODate;
  /** The two last COMPLETE program weeks, older first. */
  weeks: readonly [MuscleVolume, MuscleVolume] | null;
  lastStretchDate?: ISODate;
  hasSessions: boolean;
}

export const MOBILITY_GAP_DAYS = 7;

export function volumeRadar(i: RadarInput): Rec[] {
  const out: Rec[] = [];
  if (i.weeks) {
    const low = (Object.keys(MEV) as MuscleId[]).filter((m) => (i.weeks![0][m] ?? 0) < MEV[m] && (i.weeks![1][m] ?? 0) < MEV[m]);
    if (low.length > 0) {
      const names = low
        .slice(0, 2)
        .map((m) => MUSCLE_AR[m])
        .join(' و');
      out.push({
        id: `volume:${low.sort().join(',')}`,
        kind: 'volume',
        priority: 45,
        title: `${names} تحت الحد الأدنى`,
        body: `${low.length > 2 ? `${names} وغيرها ` : ''}أقل من الحد الأدنى للنمو أسبوعين ورا بعض (${low.map((m) => `${MUSCLE_AR[m]} ${MEV[m]}+`).join('، ')} جولات بالأسبوع). أضيفي جولة أو جولتين من تمرين يشغلها.`,
        actionLabel: 'شوفي التمارين',
        action: { type: 'goto', to: '/train' },
      });
    }
    const high = (Object.keys(MEV) as MuscleId[]).filter((m) => (i.weeks![1][m] ?? 0) > MAV_HIGH + 2);
    if (high.length > 0) {
      out.push({
        id: `volume-high:${high.sort().join(',')}`,
        kind: 'volume',
        priority: 50,
        title: `${MUSCLE_AR[high[0]!]} حجمها عالي`,
        body: 'فوق الحد الأقصى للتعافي هالأسبوع. لا تزيدين، وخلي الراحة تشتغل.',
        actionLabel: 'تمام',
        action: { type: 'goto', to: '/train' },
      });
    }
  }
  if (i.hasSessions && (!i.lastStretchDate || daysBetween(i.lastStretchDate, i.today) >= MOBILITY_GAP_DAYS)) {
    out.push({
      id: 'mobility',
      kind: 'mobility',
      priority: 30,
      title: 'تمدد خفيف يرجع لك المرونة',
      body: 'مرّ أسبوع وأكثر بدون تمدد. 5 دقايق بعد التمرين تكفي.',
      actionLabel: 'شوفي دليل التمدد',
      action: { type: 'goto', to: '/more/guide' },
    });
  }
  return out;
}

/* ───────── Ranking: only the top two on Today ───────── */

export interface RecState {
  /** Hidden until this date (snooze or ignore). */
  until?: ISODate;
}

export function visibleRecs(recs: readonly Rec[], state: Readonly<Record<string, RecState>>, today: ISODate): Rec[] {
  return recs.filter((r) => !state[r.id]?.until || state[r.id]!.until! <= today).sort((a, b) => b.priority - a.priority);
}

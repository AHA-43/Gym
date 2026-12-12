/**
 * «مدرب البيانات التنبؤي»: finds patterns in HER body's response over time. Pure functions, 100% offline,
 * no randomness: every number shown comes from a formula below and can be re-derived by hand.
 *
 * 1. sfrFingerprint     stimulus-to-fatigue ratio per exercise (machines are separate exercises)
 * 2. crossDomain        24–48 h links between food / cardio / sleep and how the next session goes
 * 3. stallForecast      effort rising while strength is flat → warn BEFORE the plateau
 * 4. livePivot          first set far below expectation at high effort → recalibrate the rest
 * 5. bodyModel + what-if simulator (weight after N weeks, time to a goal)
 *
 * Estimated 1RM = Epley, with reps-in-reserve added to the reps: w × (1 + (reps + RIR) / 30).
 * Effort mapping (as in adaptiveEngine): '3+' → RIR 3, '1-2' → 1.5, '0' → 0; unknown → 2 (neutral).
 */
import { alternativesOf, findExercise } from '../data/exercises';
import { EXERCISE_MUSCLES, LEG_EXERCISES } from '../data/muscles';
import type { HabitLog, Session, SetLog } from '../db/schema';
import type { Rec } from './adaptiveEngine';
import { addDays, daysBetween, type ISODate } from './dates';
import { fmtKg, roundDown, type Effort } from './progression';

/* ───────── shared maths ───────── */

export const RIR_OF: Record<Effort, number> = { '3+': 3, '1-2': 1.5, '0': 0 };
export const e1rm = (weight: number, reps: number, rir = 2) => weight * (1 + (reps + rir) / 30);

import { benjaminiHochberg, permutationP } from './stats';
const mean = (a: readonly number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
function sd(a: readonly number[]) {
  if (a.length < 2) return 0;
  const m = mean(a);
  return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1));
}
/** Ordinary least squares. */
export function linreg(xs: readonly number[], ys: readonly number[]): { slope: number; intercept: number } | null {
  const n = xs.length;
  if (n < 2) return null;
  const mx = mean(xs);
  const my = mean(ys);
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (xs[i]! - mx) ** 2;
    sxy += (xs[i]! - mx) * (ys[i]! - my);
  }
  if (sxx === 0) return null;
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx };
}
/** Welch's t statistic for two groups. */
function welch(a: readonly number[], b: readonly number[]): number {
  const se = Math.sqrt(sd(a) ** 2 / a.length + sd(b) ** 2 / b.length);
  return se === 0 ? 0 : (mean(a) - mean(b)) / se;
}
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const r1 = (x: number) => Math.round(x * 10) / 10;

/* ───────── data ───────── */

export interface PredictiveData {
  sessions: readonly Session[];
  /** Working sets only. */
  sets: readonly SetLog[];
  habits: readonly HabitLog[];
}

/** One exercise in one session, boiled down. */
export interface ExRecord {
  exerciseId: string;
  sessionId: string;
  date: ISODate;
  ts: number;
  e1rm: number;
  /** Mean reps-in-reserve of the sets with a recorded effort (undefined when none). */
  rir?: number;
  /** Reps lost from the first to the last set at the same weight (0..1). */
  dropOff: number;
  excluded: boolean;
}

export function exerciseRecords(data: Pick<PredictiveData, 'sessions' | 'sets'>): Map<string, ExRecord[]> {
  const bySession = new Map(data.sessions.map((s) => [s.id, s]));
  const groups = new Map<string, SetLog[]>();
  for (const s of data.sets) {
    if (s.kind !== 'work' || s.weight <= 0 || s.reps <= 0 || !bySession.has(s.sessionId)) continue;
    const k = `${s.exerciseId}|${s.sessionId}`;
    groups.set(k, [...(groups.get(k) ?? []), s]);
  }
  const out = new Map<string, ExRecord[]>();
  for (const [k, ss] of groups) {
    const [exerciseId] = k.split('|') as [string];
    const sess = bySession.get(ss[0]!.sessionId)!;
    ss.sort((a, b) => a.setIndex - b.setIndex);
    const rirs = ss.filter((x) => x.effort).map((x) => RIR_OF[x.effort!]);
    const top = Math.max(...ss.map((x) => x.weight));
    const atTop = ss.filter((x) => x.weight === top);
    const drop = atTop.length >= 2 ? clamp((atTop[0]!.reps - atTop.at(-1)!.reps) / atTop[0]!.reps, 0, 1) : 0;
    const rec: ExRecord = {
      exerciseId,
      sessionId: sess.id,
      date: sess.date,
      ts: sess.startedAt,
      e1rm: Math.max(...ss.map((x) => e1rm(x.weight, x.reps, x.effort ? RIR_OF[x.effort] : 2))),
      rir: rirs.length ? mean(rirs) : undefined,
      dropOff: drop,
      excluded: !!sess.light || !!sess.period || !!sess.manual,
    };
    out.set(exerciseId, [...(out.get(exerciseId) ?? []), rec]);
  }
  for (const [id, a] of out)
    out.set(
      id,
      a.sort((x, y) => x.ts - y.ts),
    );
  return out;
}

const nameOf = (id: string) => findExercise(id)?.nameAr ?? id;
const primaryMuscle = (id: string) => EXERCISE_MUSCLES[id]?.primary[0];

/* ───────── 1. SFR fingerprint ───────── */

export type SfrVerdict = 'high' | 'ok' | 'low' | 'insufficient';

export interface SfrEntry {
  exerciseId: string;
  nameAr: string;
  sessions: number;
  /** e1RM gain, % per week (linear fit). */
  gainPctWeek: number;
  /** 0 (easy on the body) … 1 (very costly). */
  fatigue: number;
  /** Stimulus ÷ (0.25 + fatigue). Only meaningful to compare between exercises. */
  sfr: number;
  verdict: SfrVerdict;
}

export const SFR_MIN_SESSIONS = 3;
export const SFR_MIN_SPAN_DAYS = 14;

export function sfrFingerprint(data: Pick<PredictiveData, 'sessions' | 'sets'>): SfrEntry[] {
  const out: SfrEntry[] = [];
  for (const [exerciseId, all] of exerciseRecords(data)) {
    const recs = all.filter((r) => !r.excluded);
    const span = recs.length ? daysBetween(recs[0]!.date, recs.at(-1)!.date) : 0;
    const base = { exerciseId, nameAr: nameOf(exerciseId), sessions: recs.length };
    if (recs.length < SFR_MIN_SESSIONS || span < SFR_MIN_SPAN_DAYS) {
      out.push({ ...base, gainPctWeek: 0, fatigue: 0, sfr: 0, verdict: 'insufficient' });
      continue;
    }
    const t0 = recs[0]!.date;
    const fit = linreg(
      recs.map((r) => daysBetween(t0, r.date)),
      recs.map((r) => r.e1rm),
    )!;
    const gainPctWeek = clamp(((fit.slope * 7) / mean(recs.map((r) => r.e1rm))) * 100, -2, 5);
    const rirs = recs.filter((r) => r.rir !== undefined).map((r) => r.rir!);
    const effortProx = rirs.length ? 1 - clamp(mean(rirs), 0, 4) / 4 : 0.5;
    const drop = clamp(mean(recs.map((r) => r.dropOff)) / 0.4, 0, 1);
    let dips = 0;
    for (let i = 1; i < recs.length; i++) if (recs[i]!.e1rm < recs[i - 1]!.e1rm * 0.95) dips++;
    const fatigue = 0.5 * effortProx + 0.3 * drop + 0.2 * (dips / (recs.length - 1));
    const sfr = gainPctWeek / (0.25 + fatigue);
    const verdict: SfrVerdict =
      (gainPctWeek <= 0.25 && fatigue >= 0.5) || (gainPctWeek < 0 && fatigue >= 0.4)
        ? 'low'
        : sfr >= 3 && gainPctWeek >= 2.5
          ? 'high'
          : 'ok';
    out.push({
      ...base,
      gainPctWeek: r1(gainPctWeek),
      fatigue: Math.round(fatigue * 100) / 100,
      sfr: Math.round(sfr * 100) / 100,
      verdict,
    });
  }
  // «high» is relative to her own other exercises once she has enough of them (top quarter).
  const rated = out.filter((e) => e.verdict !== 'insufficient').sort((a, b) => b.sfr - a.sfr);
  if (rated.length >= 5) {
    const cut = rated[Math.floor(rated.length / 4)]!.sfr;
    for (const e of rated) if (e.verdict === 'high' && e.sfr < cut) e.verdict = 'ok';
  }
  return out.sort((a, b) => b.sfr - a.sfr);
}

/** The weakest exercise of hers (if any) with the best replacement the data supports. */
export function sfrRecs(entries: readonly SfrEntry[]): Rec[] {
  const lows = entries.filter((e) => e.verdict === 'low').sort((a, b) => a.sfr - b.sfr);
  const worst = lows[0];
  if (!worst) return [];
  const muscle = primaryMuscle(worst.exerciseId);
  const better = entries.find(
    (e) => e.verdict === 'high' && e.exerciseId !== worst.exerciseId && muscle && primaryMuscle(e.exerciseId) === muscle,
  );
  const alts = alternativesOf(findExercise(worst.exerciseId)!);
  const numbers = `تطوّر قوتك فيه ${worst.gainPctWeek}% بالأسبوع مع إجهاد عالي (${Math.round(worst.fatigue * 100)}/100).`;
  if (better && !alts.some((a) => a.id === better.exerciseId)) {
    return [
      {
        id: `sfr:${worst.exerciseId}`,
        kind: 'sfr',
        priority: 52,
        exerciseId: worst.exerciseId,
        title: `${worst.nameAr}: عائده ضعيف عندك`,
        body: `${numbers} بينما ${better.nameAr} لنفس العضلة يعطيك ${better.gainPctWeek}% بالأسبوع بإجهاد أقل. فكّري تعطينه الأولوية.`,
        actionLabel: 'شوفي المقارنة',
        action: { type: 'goto', to: '/more/analytics' },
      },
    ];
  }
  const alt = alts[0];
  if (!alt) return [];
  return [
    {
      id: `sfr:${worst.exerciseId}`,
      kind: 'sfr',
      priority: 52,
      exerciseId: worst.exerciseId,
      title: `${worst.nameAr}: عائده ضعيف عندك`,
      body: `${numbers}${better ? ` ${better.nameAr} أعطاك ${better.gainPctWeek}% بالأسبوع.` : ''} جرّبي البديل (${alt.nameAr}) بالحصة الجاية.`,
      actionLabel: 'بدّليه بالحصة الجاية',
      action: { type: 'swap', exerciseId: worst.exerciseId },
    },
  ];
}

/* ───────── 2. Cross-domain patterns ───────── */

export type FactorId = 'carbs' | 'protein' | 'kcal' | 'cardio' | 'steps' | 'sleep';

interface FactorDef {
  id: FactorId;
  /** Value on the day(s) before a session, or undefined when not logged. */
  value: (date: ISODate, ctx: DayContext) => number | undefined;
  /** «عندما يقل [label] عن 150 غرام». */
  label: string;
  unit: string;
  binary?: boolean;
  to: string;
}

interface DayContext {
  habit: (d: ISODate) => HabitLog | undefined;
  cardioMin: (d: ISODate) => number;
}

const FACTORS: readonly FactorDef[] = [
  { id: 'carbs', label: 'الكارب باليوم السابق', unit: 'غرام', to: '/habits', value: (d, c) => c.habit(addDays(d, -1))?.carbsG },
  { id: 'protein', label: 'البروتين باليوم السابق', unit: 'غرام', to: '/habits', value: (d, c) => c.habit(addDays(d, -1))?.proteinG },
  { id: 'kcal', label: 'سعراتك باليوم السابق', unit: 'سعرة', to: '/habits', value: (d, c) => c.habit(addDays(d, -1))?.kcal },
  {
    id: 'cardio',
    label: 'الكارديو خلال آخر يومين',
    unit: 'دقيقة',
    to: '/more/analytics',
    value: (d, c) => c.cardioMin(addDays(d, -1)) + c.cardioMin(addDays(d, -2)),
  },
  { id: 'steps', label: 'خطواتك باليوم السابق', unit: 'خطوة', to: '/habits', value: (d, c) => c.habit(addDays(d, -1))?.steps },
  {
    id: 'sleep',
    label: 'النوم الكافي',
    unit: '',
    binary: true,
    to: '/habits',
    value: (d, c) => (c.habit(d)?.sleep === undefined ? undefined : c.habit(d)!.sleep ? 1 : 0),
  },
];

export interface Finding {
  id: string;
  factor: FactorId;
  group: 'all' | 'legs';
  /** Where the split was made (the cut-off that separates her good and bad days best). */
  threshold: number;
  /** Which side performs worse. */
  worseWhen: 'low' | 'high';
  /** Size of the gap, in % of estimated strength. Always positive. */
  effectPct: number;
  n: number;
  t: number;
  confidence: 'initial' | 'good';
  /** Permutation p-value of the whole search (split included), corrected across all tests (BH). */
  p: number;
  textAr: string;
  to: string;
}

const MIN_GROUP = 3;
const MIN_SESSIONS = 8;
const MIN_EFFECT_PCT = 3;
/** The split point is searched (not fixed), so the bar is higher than for a single pre-chosen test. */
const MIN_T = 4;
const GOOD_T = 5.5;

/** Residual of each session against the exercise's own progress line: removes «she just got stronger». */
function sessionScores(data: PredictiveData): { date: ISODate; all: number; legs?: number }[] {
  const recs = exerciseRecords(data);
  const residual = new Map<string, number>(); // `${sessionId}|${exerciseId}` → %
  for (const [exerciseId, all] of recs) {
    const r = all.filter((x) => !x.excluded);
    if (r.length < 4 || daysBetween(r[0]!.date, r.at(-1)!.date) < 14) continue;
    const t0 = r[0]!.date;
    const fit = linreg(
      r.map((x) => daysBetween(t0, x.date)),
      r.map((x) => x.e1rm),
    );
    if (!fit) continue;
    for (const x of r) {
      const expected = fit.intercept + fit.slope * daysBetween(t0, x.date);
      if (expected > 0) residual.set(`${x.sessionId}|${exerciseId}`, (x.e1rm / expected - 1) * 100);
    }
  }
  const out: { date: ISODate; all: number; legs?: number }[] = [];
  for (const s of data.sessions) {
    if (s.light || s.period || s.manual) continue;
    const mine = [...residual].filter(([k]) => k.startsWith(`${s.id}|`));
    if (mine.length < 2) continue;
    const legSets = data.sets.filter((x) => x.sessionId === s.id && LEG_EXERCISES.has(x.exerciseId)).length;
    const legRes = mine.filter(([k]) => LEG_EXERCISES.has(k.split('|')[1]!)).map(([, v]) => v);
    out.push({ date: s.date, all: mean(mine.map(([, v]) => v)), legs: legSets >= 6 && legRes.length >= 2 ? mean(legRes) : undefined });
  }
  return out;
}

function conditionAr(f: FactorDef, thr: number, worseWhen: 'low' | 'high'): string {
  if (f.binary) return worseWhen === 'low' ? 'ما تنامين كفاية' : 'تنامين كفاية';
  const step = f.unit === 'خطوة' ? 500 : f.unit === 'سعرة' ? 50 : 5;
  const n = Math.round(thr / step) * step;
  return worseWhen === 'low' ? `${f.label} يقل عن ${n} ${f.unit}` : `${f.label} يزيد عن ${n} ${f.unit}`;
}

/** The cut-off (between her 25th and 75th percentile) that separates good days from bad days best. */
function bestSplit(pts: readonly { v: number; score: number }[], binary: boolean): { thr: number; lowG: number[]; highG: number[] } | null {
  const vals = [...new Set(pts.map((p) => p.v))].sort((a, b) => a - b);
  const cands: number[] = binary ? [0.5] : vals.slice(0, -1).map((v, i) => (v + vals[i + 1]!) / 2);
  const scored: { thr: number; lowG: number[]; highG: number[]; t: number }[] = [];
  for (const thr of cands) {
    const lowG = pts.filter((p) => p.v < thr).map((p) => p.score);
    const highG = pts.filter((p) => p.v >= thr).map((p) => p.score);
    if (lowG.length < MIN_GROUP || highG.length < MIN_GROUP) continue;
    scored.push({ thr, lowG, highG, t: Math.abs(welch(lowG, highG)) });
  }
  if (scored.length === 0) return null;
  const top = Math.max(...scored.map((x) => x.t));
  // Many cut-offs separate the same days equally well: take the middle of that plateau.
  const ties = scored.filter((x) => x.t >= top - 1e-9);
  return ties[Math.floor(ties.length / 2)]!;
}

export function crossDomain(data: PredictiveData): Finding[] {
  const byDate = new Map(data.habits.map((h) => [h.date, h]));
  const cardio = new Map<ISODate, number>();
  for (const s of data.sessions) {
    let m = 0;
    for (const b of s.blocks ?? []) if (b.type === 'cardio' && b.done && !b.skipped) m += b.minutes ?? 15;
    if (m) cardio.set(s.date, (cardio.get(s.date) ?? 0) + m);
  }
  const ctx: DayContext = { habit: (d) => byDate.get(d), cardioMin: (d) => cardio.get(d) ?? 0 };
  const scores = sessionScores(data);
  const found: Finding[] = [];
  for (const group of ['legs', 'all'] as const) {
    const rows = scores
      .filter((s) => (group === 'legs' ? s.legs !== undefined : true))
      .map((s) => ({ date: s.date, score: group === 'legs' ? s.legs! : s.all }));
    for (const f of FACTORS) {
      const pts = rows.flatMap((r) => {
        const v = f.value(r.date, ctx);
        return v === undefined ? [] : [{ v, score: r.score }];
      });
      if (pts.length < MIN_SESSIONS) continue;
      const best = bestSplit(pts, !!f.binary);
      if (!best) continue;
      const { thr, lowG, highG } = best;
      const diff = mean(lowG) - mean(highG);
      const t = welch(lowG, highG);
      if (Math.abs(diff) < MIN_EFFECT_PCT || Math.abs(t) < MIN_T) continue;
      const pv = permutationP(
        pts.map((x) => x.score),
        (sc) => {
          const b = bestSplit(
            pts.map((x, i) => ({ v: x.v, score: sc[i]! })),
            !!f.binary,
          );
          return b ? Math.abs(welch(b.lowG, b.highG)) : 0;
        },
        Math.abs(t),
        300,
        11 + found.length,
      );
      const worseWhen = diff < 0 ? 'low' : 'high';
      const effectPct = Math.round(Math.abs(diff));
      const who = group === 'legs' ? 'أيام الأرجل' : 'أيام التمرين';
      found.push({
        id: `${group}:${f.id}`,
        factor: f.id,
        group,
        threshold: thr,
        worseWhen,
        effectPct,
        n: pts.length,
        t: Math.round(t * 10) / 10,
        confidence: pts.length >= 12 && Math.abs(t) >= GOOD_T ? 'good' : 'initial',
        p: Math.round(pv * 1000) / 1000,
        textAr: `أداؤك في ${who} ينخفض ${effectPct}% تقريبًا عندما ${conditionAr(f, thr, worseWhen)}.`,
        to: f.to,
      });
    }
  }
  // Multiple comparisons: 6 factors × 2 groups were tested → Benjamini–Hochberg on the permutation p-values.
  const TESTS = FACTORS.length * 2;
  const padded = [...found.map((x) => x.p), ...new Array<number>(Math.max(0, TESTS - found.length)).fill(1)];
  const keep = benjaminiHochberg(padded, 0.05);
  const survivors = found.filter((_, i) => keep[i]);
  // One finding per factor: prefer the stronger one (legs usually).
  const best = new Map<FactorId, Finding>();
  for (const x of survivors) {
    const cur = best.get(x.factor);
    if (!cur || x.effectPct * Math.abs(x.t) > cur.effectPct * Math.abs(cur.t)) best.set(x.factor, x);
  }
  return [...best.values()].sort((a, b) => b.effectPct * Math.abs(b.t) - a.effectPct * Math.abs(a.t));
}

export function patternRecs(findings: readonly Finding[]): Rec[] {
  return findings.slice(0, 1).map((f) => ({
    id: `pattern:${f.id}`,
    kind: 'pattern' as const,
    priority: 58,
    title: 'اكتشفنا نمط في بياناتك',
    body: `${f.textAr} (من ${f.n} حصة${f.confidence === 'initial' ? '، مؤشر أولي وبيتأكد مع الوقت' : ''}).`,
    actionLabel: 'شوفي التفاصيل',
    action: { type: 'goto' as const, to: f.to },
  }));
}

/* ───────── 3. Stall & fatigue forecast ───────── */

export interface StallForecast {
  exerciseId: string;
  nameAr: string;
  /** Mean RIR of the earlier / later half of the window. */
  rirBefore: number;
  rirAfter: number;
  /** Estimated-strength change across the window, %. */
  e1rmChangePct: number;
  severity: 'watch' | 'fatigue';
}

export function stallForecast(records: ReadonlyMap<string, readonly ExRecord[]>): StallForecast[] {
  const out: StallForecast[] = [];
  for (const [exerciseId, all] of records) {
    const win = all.filter((r) => !r.excluded).slice(-4);
    if (win.length < 3) continue;
    const known = win.filter((r) => r.rir !== undefined);
    if (known.length < 3) continue;
    const half = Math.floor(win.length / 2);
    const early = win.slice(0, half);
    const late = win.slice(win.length - half);
    const rirBefore = mean(early.filter((r) => r.rir !== undefined).map((r) => r.rir!));
    const rirAfter = mean(late.filter((r) => r.rir !== undefined).map((r) => r.rir!));
    const change = (mean(late.map((r) => r.e1rm)) / mean(early.map((r) => r.e1rm)) - 1) * 100;
    const effortRose = rirBefore - rirAfter >= 0.6 && rirAfter <= 1.6;
    if (!effortRose || change > 1.5) continue;
    out.push({
      exerciseId,
      nameAr: nameOf(exerciseId),
      rirBefore: r1(rirBefore),
      rirAfter: r1(rirAfter),
      e1rmChangePct: r1(change),
      severity: change <= -3 ? 'fatigue' : 'watch',
    });
  }
  return out.sort((a, b) => (a.severity === b.severity ? a.e1rmChangePct - b.e1rmChangePct : a.severity === 'fatigue' ? -1 : 1));
}

export interface ForecastContext {
  week: number;
  lastDeloadWeek?: number;
  activeDeloadWeek?: number;
}

export function forecastRecs(f: readonly StallForecast[], c: ForecastContext): Rec[] {
  if (f.length === 0) return [];
  const canDeload = c.week <= 12 && c.activeDeloadWeek !== c.week && (c.lastDeloadWeek === undefined || c.week - c.lastDeloadWeek >= 3);
  if (f.length >= 3 && canDeload) {
    return [
      {
        id: 'forecast:deload',
        kind: 'forecast',
        priority: 76,
        title: `إشارات إرهاق في ${f.length} تمارين`,
        body: `جهدك ارتفع وقوتك ما تزيد في ${f
          .slice(0, 3)
          .map((x) => x.nameAr)
          .join('، ')}. أسبوع تخفيف الحمل الحين أفضل من ثبات يجي بعد أسبوعين.`,
        actionLabel: 'فعّلي أسبوع التخفيف',
        action: { type: 'deload', week: c.week },
      },
    ];
  }
  return f.slice(0, 1).map((x) => ({
    id: `forecast:${x.exerciseId}`,
    kind: 'forecast' as const,
    priority: 74,
    exerciseId: x.exerciseId,
    title: `${x.nameAr}: ثبات قريب`,
    body: `جهدك ارتفع من باقي ~${x.rirBefore} تكرار إلى ~${x.rirAfter} بينما قوتك التقديرية ${x.e1rmChangePct >= 0 ? 'زادت' : 'نزلت'} ${Math.abs(x.e1rmChangePct)}% فقط. نخفّف جولة وحدة بالحصة الجاية ونحافظ على الجودة.`,
    actionLabel: 'خفّفي جولة بالحصة الجاية',
    action: { type: 'trim-set' as const, exerciseId: x.exerciseId },
  }));
}

/* ───────── 4. Live in-session pivot ───────── */

export interface LivePivotInput {
  exerciseId: string;
  /** Weight of the set just logged. */
  weight: number;
  reps: number;
  effort?: Effort;
  /** Bottom of the prescribed range (used when she has no earlier first set at this weight). */
  rangeMin: number;
  /** First-set reps of her last session at the SAME weight, when known. */
  previousFirstReps?: number;
  /** Work sets still to do for this exercise. */
  remainingSets: number;
  stepKg: number;
}

export interface LivePivot {
  expectedReps: number;
  shortBy: number;
  newWeight: number;
  /** Also drop one of the remaining sets. */
  trimSet: boolean;
  messageAr: string;
}

export const PIVOT_SHORT_BY = 2;
export const PIVOT_WEIGHT_CUT = 0.05;

export function livePivot(i: LivePivotInput): LivePivot | null {
  if (i.remainingSets <= 0 || (i.effort !== '0' && i.effort !== '1-2')) return null;
  const expectedReps = i.previousFirstReps ?? i.rangeMin;
  const shortBy = expectedReps - i.reps;
  if (shortBy < PIVOT_SHORT_BY) return null;
  let newWeight = roundDown(i.weight * (1 - PIVOT_WEIGHT_CUT), i.stepKg);
  if (newWeight >= i.weight) newWeight = Math.max(i.stepKg, i.weight - i.stepKg);
  const trimSet = i.remainingSets >= 3 && i.effort === '0';
  return {
    expectedReps,
    shortBy,
    newWeight,
    trimSet,
    messageAr: `الجولة الأولى طلعت أقل بـ ${shortBy} تكرار من المتوقع (${expectedReps}) وكانت شديدة. ${trimSet ? 'نخفّف الوزن لـ' : 'نعدّل الباقي على'} ${fmtKg(newWeight)} كجم${trimSet ? ' ونشيل جولة وحدة' : ''} ونحافظ على جودة التمرين.`,
  };
}

/* ───────── 5. Body model & what-if simulator ───────── */

export const KCAL_PER_KG = 7700;
/** Rough metabolic adaptation: maintenance moves ~22 kcal per kg of body-weight change. */
export const KCAL_PER_KG_ADAPT = 22;

export interface BodyModel {
  /** 7-day moving average now (kg). */
  maKg: number;
  /** Trend of the moving average, kg per week (negative = losing). */
  slopeKgWeek: number;
  /** Average logged calories over the window. */
  avgKcal: number;
  /** Maintenance calories implied by (calories − what the scale shows). */
  tdee: number;
  weighInDays: number;
  kcalDays: number;
}

export const BODY_WINDOW_DAYS = 21;
export const MIN_WEIGH_INS = 8;
export const MIN_KCAL_DAYS = 7;

/** 7-day moving average of weigh-ins as of each day in [from, to]. */
export function movingAverage(
  weights: readonly { date: ISODate; kg: number }[],
  from: ISODate,
  to: ISODate,
): { date: ISODate; kg: number }[] {
  const out: { date: ISODate; kg: number }[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const w = weights.filter((x) => daysBetween(x.date, d) >= 0 && daysBetween(x.date, d) < 7).map((x) => x.kg);
    if (w.length) out.push({ date: d, kg: mean(w) });
  }
  return out;
}

export function bodyModel(habits: readonly HabitLog[], today: ISODate): BodyModel | null {
  const from = addDays(today, -(BODY_WINDOW_DAYS - 1));
  const inWin = habits.filter((h) => h.date >= from && h.date <= today);
  const weights = habits
    .filter((h) => h.weightKg && h.date >= addDays(from, -6) && h.date <= today)
    .map((h) => ({ date: h.date, kg: h.weightKg! }));
  const weighInDays = inWin.filter((h) => h.weightKg).length;
  const kcals = inWin.filter((h) => h.kcal).map((h) => h.kcal!);
  if (weighInDays < MIN_WEIGH_INS || kcals.length < MIN_KCAL_DAYS) return null;
  const ma = movingAverage(weights, from, today);
  if (ma.length < 7) return null;
  const fit = linreg(
    ma.map((p) => daysBetween(from, p.date)),
    ma.map((p) => p.kg),
  );
  if (!fit) return null;
  const avgKcal = mean(kcals);
  const slopeDay = fit.slope;
  return {
    maKg: ma.at(-1)!.kg,
    slopeKgWeek: slopeDay * 7,
    avgKcal,
    tdee: avgKcal - slopeDay * KCAL_PER_KG,
    weighInDays,
    kcalDays: kcals.length,
  };
}

/** Weight at the end of each week for `weeks` weeks if she eats `deltaKcal` more (or less) than now. */
export function projectWeight(m: BodyModel, deltaKcal: number, weeks: number): { week: number; kg: number }[] {
  let kg = m.maKg;
  let tdee = m.tdee;
  const intake = m.avgKcal + deltaKcal;
  const out = [{ week: 0, kg }];
  for (let w = 1; w <= weeks; w++) {
    for (let d = 0; d < 7; d++) {
      kg += (intake - tdee) / KCAL_PER_KG;
      tdee = m.tdee + (kg - m.maKg) * KCAL_PER_KG_ADAPT;
    }
    out.push({ week: w, kg: r1(kg) });
  }
  return out;
}

/** Weeks until the moving average reaches `targetKg` at the given calorie change (null = never, or beyond 2 years). */
export function weeksToWeight(m: BodyModel, targetKg: number, deltaKcal = 0): number | null {
  const path = projectWeight(m, deltaKcal, 104);
  const up = targetKg >= m.maKg;
  const hit = path.find((p) => (up ? p.kg >= targetKg : p.kg <= targetKg));
  return hit ? hit.week : null;
}

export interface StrengthModel {
  exerciseId: string;
  nameAr: string;
  currentKg: number;
  gainKgWeek: number;
  sessions: number;
}

export function strengthModel(records: ReadonlyMap<string, readonly ExRecord[]>, exerciseId: string): StrengthModel | null {
  const r = (records.get(exerciseId) ?? []).filter((x) => !x.excluded);
  if (r.length < 4 || daysBetween(r[0]!.date, r.at(-1)!.date) < 21) return null;
  const t0 = r[0]!.date;
  const fit = linreg(
    r.map((x) => daysBetween(t0, x.date)),
    r.map((x) => x.e1rm),
  );
  if (!fit) return null;
  const now = fit.intercept + fit.slope * daysBetween(t0, r.at(-1)!.date);
  return { exerciseId, nameAr: nameOf(exerciseId), currentKg: r1(now), gainKgWeek: r1(fit.slope * 7), sessions: r.length };
}

/** Weeks to reach a target estimated 1RM on the current linear pace (null when she isn't progressing). */
export function weeksToStrength(m: StrengthModel, targetKg: number): number | null {
  if (targetKg <= m.currentKg) return 0;
  if (m.gainKgWeek <= 0.05) return null;
  return Math.ceil((targetKg - m.currentKg) / m.gainKgWeek);
}

/* ───────── everything for the home screen ───────── */

export interface PredictiveOutput {
  sfr: SfrEntry[];
  findings: Finding[];
  forecasts: StallForecast[];
  recs: Rec[];
}

export function predictiveAnalysis(data: PredictiveData, ctx: ForecastContext): PredictiveOutput {
  const records = exerciseRecords(data);
  const sfr = sfrFingerprint(data);
  const findings = crossDomain(data);
  const forecasts = stallForecast(records);
  return { sfr, findings, forecasts, recs: [...forecastRecs(forecasts, ctx), ...patternRecs(findings), ...sfrRecs(sfr)] };
}

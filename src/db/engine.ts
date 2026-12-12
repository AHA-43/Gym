import { coordinate } from '../logic/recommendationCoordinator';
import { getExercise, alternativesOf } from '../data/exercises';
import { EXERCISE_MUSCLES, LEG_EXERCISES, type MuscleId } from '../data/muscles';
import type { RepRange } from '../data/types';
import {
  autoProgression,
  calorieAdvice,
  deloadAdvice,
  muscleVolume,
  plateau,
  recoveryGuard,
  visibleRecs,
  volumeRadar,
  type ExerciseInput,
  type MuscleVolume,
  type Rec,
} from '../logic/adaptiveEngine';
import { addDays, daysBetween } from '../logic/dates';
import { predictiveAnalysis } from '../logic/predictiveCoachEngine';
import type { SessionPerf } from '../logic/progression';
import { db, type HabitLog, type Session, type SetLog, type Settings } from './schema';
import { updateSettings } from './repo';

/** Raw material the engine works on. Everything stays on the phone. */
export interface EngineData {
  settings: Settings;
  sessions: Session[];
  sets: SetLog[];
  habits: HabitLog[];
  painTimestamps: number[];
  painEvents?: { exerciseId: string; timestamp: number }[];
  machineJumps: Record<string, number | undefined>;
}

export async function loadEngineData(): Promise<EngineData | null> {
  const settings = await db.settings.get('app');
  if (!settings) return null;
  const [sessions, sets, habits, pain, machines] = await Promise.all([
    db.sessions.where('status').equals('done').toArray(),
    db.sets.toArray(),
    db.habits.toArray(),
    db.pain.toArray(),
    db.machineSettings.toArray(),
  ]);
  return {
    settings,
    sessions,
    sets: sets.filter((s) => s.kind === 'work'),
    habits,
    painTimestamps: pain.map((p) => p.timestamp),
    painEvents: pain.map((p) => ({ exerciseId: p.exerciseId, timestamp: p.timestamp })),
    machineJumps: Object.fromEntries(machines.map((m) => [m.exerciseId, m.minJumpKg])),
  };
}

/** Per exercise (the machine really used), working sets only, oldest → newest. */
export function buildHistories(sessions: readonly Session[], sets: readonly SetLog[]): Map<string, SessionPerf[]> {
  const byId = new Map(sessions.map((s) => [s.id, s]));
  const group = new Map<string, SetLog[]>();
  for (const s of sets) {
    if (s.kind !== 'work' || !byId.has(s.sessionId)) continue;
    const k = `${s.exerciseId}|${s.sessionId}`;
    group.set(k, [...(group.get(k) ?? []), s]);
  }
  const out = new Map<string, (SessionPerf & { ts: number })[]>();
  for (const [k, ss] of group) {
    const exerciseId = k.split('|')[0]!;
    const sess = byId.get(ss[0]!.sessionId)!;
    ss.sort((a, b) => a.setIndex - b.setIndex);
    const first = ss[0]!;
    const block = sess.blocks[first.blockIndex];
    const slot = block?.type === 'lift' ? block.slots[first.slotIndex] : undefined;
    const arr = out.get(exerciseId) ?? [];
    arr.push({
      date: sess.date,
      ts: sess.startedAt,
      sets: ss.map((x) => ({ weight: x.weight, reps: x.reps, effort: x.effort })),
      repsRange: slot?.reps ?? [10, 12],
      plannedSets: slot?.sets ?? ss.length,
      excluded: sess.light || !!sess.period || !!slot?.painStopped || !!slot?.painFlag,
    });
    out.set(exerciseId, arr);
  }
  return new Map([...out].map(([id, a]) => [id, a.sort((x, y) => x.ts - y.ts).map(({ ts: _ts, ...r }) => r)]));
}

function weekVolume(data: EngineData, week: number): MuscleVolume {
  const ids = new Set(data.sessions.filter((s) => s.week === week).map((s) => s.id));
  return muscleVolume(data.sets.filter((s) => ids.has(s.sessionId)));
}

const sessionsInWeek = (data: EngineData, week: number) => data.sessions.filter((s) => s.week === week && !s.manual).length;

export interface EngineContext {
  today: string;
  nowMs: number;
  week: number;
  /** Day the next session will be (cardio guard only matters on D). */
  nextDayId: string;
}

/** All recommendations, best first, with snoozed/ignored ones filtered out. */
export function computeRecs(data: EngineData, ctx: EngineContext, opts: { includeHidden?: boolean } = {}): Rec[] {
  const { settings } = data;
  const recs: Rec[] = [];
  const histories = buildHistories(data.sessions, data.sets);
  const lastWeekVol = ctx.week > 1 && sessionsInWeek(data, ctx.week - 1) >= 3 ? weekVolume(data, ctx.week - 1) : undefined;

  // 1 + 2: per exercise, only for the ones she actually trains
  const vols: { exerciseId: string; prev: number; last: number }[] = [];
  for (const [exerciseId, history] of histories) {
    const def = getExercise(exerciseId);
    const muscle = EXERCISE_MUSCLES[exerciseId]?.primary[0] as MuscleId | undefined;
    const last = history.at(-1);
    const input: ExerciseInput = {
      exerciseId,
      nameAr: def.nameAr,
      history,
      stepKg: def.stepKg,
      nextRange: (last?.repsRange ?? [10, 12]) as RepRange,
      machineMinJumpKg: data.machineJumps[exerciseId],
      hasAlternative: alternativesOf(def).length > 0 || def.kind !== 'main',
      muscleWeeklySets: muscle && lastWeekVol ? lastWeekVol[muscle] : undefined,
    };
    const prog = autoProgression(input);
    if (prog) recs.push(prog);
    else {
      const p = plateau(input);
      if (p) recs.push(p);
    }
    const vol = history.filter((s) => !s.excluded).map((s) => s.sets.reduce((a, x) => a + x.weight * x.reps, 0));
    if (vol.length >= 2) vols.push({ exerciseId, prev: vol.at(-2)!, last: vol.at(-1)! });
  }

  // 3: calories
  const weights = data.habits.filter((h) => h.weightKg).map((h) => ({ date: h.date, kg: h.weightKg! }));
  const kcalDays = data.habits.filter((h) => h.kcal && daysBetween(h.date, ctx.today) >= 0 && daysBetween(h.date, ctx.today) < 14).length;
  const cal = calorieAdvice({
    goal: settings.goal ?? 'cut',
    today: ctx.today,
    weights,
    kcalLoggedDays: kcalDays,
    target: settings.kcalTarget,
  });
  if (cal)
    recs.push(
      settings.kcalTarget || cal.action.type !== 'kcal'
        ? cal
        : { ...cal, actionLabel: 'حددي هدف سعراتك أول', action: { type: 'goto', to: '/habits' } },
    );

  // 4: deload
  const strainDates = new Set<string>();
  for (const h of data.habits)
    if (h.energy === 'low' && daysBetween(h.date, ctx.today) >= 0 && daysBetween(h.date, ctx.today) < 7) strainDates.add(h.date);
  for (const t of data.painTimestamps) {
    const d = new Date(t);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (daysBetween(iso, ctx.today) >= 0 && daysBetween(iso, ctx.today) < 7) strainDates.add(iso);
  }
  const d = deloadAdvice({
    week: ctx.week,
    lastDeloadWeek: settings.lastDeloadWeek,
    activeDeloadWeek: settings.deloadWeek,
    volumes: vols,
    strainDays7: strainDates.size,
  });
  if (d) recs.push(d);

  // 5: recovery guard
  const legSetsIn = (id: string) => data.sets.filter((s) => s.sessionId === id && LEG_EXERCISES.has(s.exerciseId)).length;
  const in7 = data.sessions.filter((s) => daysBetween(s.date, ctx.today) >= 0 && daysBetween(s.date, ctx.today) < 7);
  const rg = recoveryGuard({
    nowMs: ctx.nowMs,
    today: ctx.today,
    sessions: data.sessions.filter((s) => !s.manual).map((s) => ({ finishedAt: s.finishedAt, date: s.date, legSets: legSetsIn(s.id) })),
    hiitCardio7: in7.filter((s) => s.blocks.some((b) => b.type === 'cardio' && b.done && b.mode === 'intervals')).length,
    legSets7: in7.reduce((a, s) => a + legSetsIn(s.id), 0),
    cardioNext: ctx.nextDayId === 'D' && settings.zone2Date !== ctx.today,
  });
  if (rg) recs.push(rg);

  // 6: radar (full-template weeks only: from week 5 on)
  const w1 = ctx.week - 2;
  const complete = (w: number) => sessionsInWeek(data, w) >= 3;
  const stretch = data.sessions
    .filter((s) => s.stretchDone)
    .map((s) => s.date)
    .sort()
    .at(-1);
  recs.push(
    ...volumeRadar({
      today: ctx.today,
      weeks: w1 >= 5 && complete(w1) && complete(w1 + 1) ? [weekVolume(data, w1), weekVolume(data, w1 + 1)] : null,
      lastStretchDate: stretch,
      hasSessions: data.sessions.some((s) => !s.manual),
    }),
  );

  // 7–10: the predictive coach (SFR fingerprint, cross-domain patterns, early stall/fatigue forecast)
  recs.push(
    ...predictiveAnalysis(data, { week: ctx.week, lastDeloadWeek: settings.lastDeloadWeek, activeDeloadWeek: settings.deloadWeek }).recs,
  );

  const painByExercise: Record<string, number> = {};
  let pain7 = 0;
  for (const e of data.painEvents ?? []) {
    const ageDays = (ctx.nowMs - e.timestamp) / 86_400_000;
    if (ageDays < 0 || ageDays > 14) continue;
    painByExercise[e.exerciseId] = (painByExercise[e.exerciseId] ?? 0) + 1;
    if (ageDays <= 7) pain7++;
  }
  const coordinated = coordinate(recs, { painByExercise, pain7 });
  return opts.includeHidden ? coordinated : visibleRecs(coordinated, settings.recState ?? {}, ctx.today);
}

/** The engine's decision for one exercise (shown on its card in workout mode). */
export async function exerciseRec(exerciseId: string, ctx: EngineContext): Promise<Rec | null> {
  const data = await loadEngineData();
  if (!data) return null;
  return computeRecs(data, ctx, { includeHidden: true }).find((r) => r.exerciseId === exerciseId) ?? null;
}

export async function recsNow(ctx: EngineContext): Promise<Rec[]> {
  const data = await loadEngineData();
  return data ? computeRecs(data, ctx) : [];
}

/** Local decision log: shown / applied / hidden. Capped, stays on device. */
export async function logDecision(rec: Rec, event: 'applied' | 'snoozed' | 'ignored', today: string): Promise<void> {
  try {
    const s = await db.settings.get('app');
    const log = [...(s?.recLog ?? []), { id: rec.id, kind: rec.kind, event, date: today }].slice(-200);
    await updateSettings({ recLog: log });
  } catch {
    /* logging must never break the app */
  }
}

/** Hide a recommendation for `days` days (snooze 3, ignore 14). */
export async function hideRec(id: string, today: string, days: number): Promise<void> {
  const s = await db.settings.get('app');
  await updateSettings({ recState: { ...(s?.recState ?? {}), [id]: { until: addDays(today, days) } } });
}

export async function snoozeRec(rec: Rec, today: string): Promise<void> {
  await hideRec(rec.id, today, 3);
  await logDecision(rec, 'snoozed', today);
}
export async function ignoreRec(rec: Rec, today: string): Promise<void> {
  await hideRec(rec.id, today, 14);
  await logDecision(rec, 'ignored', today);
}

/** What «تطبيق» does. Returns a short confirmation for the toast, or a route to open. */
export async function applyRec(rec: Rec, today: string): Promise<{ message: string; goto?: string }> {
  const s = (await db.settings.get('app'))!;
  // Idempotent: applying the same rec twice (double tap, re-render) does nothing the second time.
  const key = `applied:${rec.id}`;
  if ((s.recState?.[key]?.until ?? '') >= today && s.recState?.[key] && rec.action.type !== 'goto') {
    return { message: 'تم تطبيقها من قبل' };
  }
  if (rec.action.type !== 'goto') {
    await updateSettings({ recState: { ...(s.recState ?? {}), [key]: { until: addDays(today, 1) } } });
  }
  void logDecision(rec, 'applied', today);
  const a = rec.action;
  switch (a.type) {
    case 'weight':
      await updateSettings({ overrides: { ...(s.overrides ?? {}), [a.exerciseId]: { weight: a.weight, reps: a.reps } } });
      await hideRec(rec.id, today, 7);
      return { message: 'تمام! الوزن الجديد جاهز في التمرين الجاي' };
    case 'extra-set':
      await updateSettings({ extraSets: [...new Set([...(s.extraSets ?? []), a.exerciseId])] });
      await hideRec(rec.id, today, 14);
      return { message: 'أضفنا جولة للتمرين الجاي' };
    case 'trim-set':
      await updateSettings({ trimSets: [...new Set([...(s.trimSets ?? []), a.exerciseId])] });
      await hideRec(rec.id, today, 14);
      return { message: 'خففنا جولة من التمرين بالحصة الجاية' };
    case 'swap':
      await updateSettings({ preferAlt: [...new Set([...(s.preferAlt ?? []), a.exerciseId])] });
      await hideRec(rec.id, today, 14);
      return { message: 'بنبدّله ببديل بالتمرين الجاي' };
    case 'kcal':
      await updateSettings({ kcalTarget: Math.max(1000, (s.kcalTarget ?? 0) + a.delta) });
      await hideRec(rec.id, today, 14);
      return { message: `هدفك الجديد ${Math.max(1000, (s.kcalTarget ?? 0) + a.delta)} سعرة` };
    case 'deload':
      await updateSettings({ deloadWeek: a.week, lastDeloadWeek: a.week });
      return { message: 'فعّلنا أسبوع التخفيف، وبيرجع الجدول لوحده' };
    case 'zone2':
      await updateSettings({ zone2Date: today });
      return { message: 'كارديو اليوم خفيف (Zone 2) 🚶‍♀️' };
    case 'goto':
      await hideRec(rec.id, today, 7);
      return { message: '', goto: a.to };
  }
}

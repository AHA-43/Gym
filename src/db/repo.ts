/**
 * Repository layer: the only module that talks to IndexedDB.
 * Screens call these functions; a future cloud sync can wrap them.
 */
import { alternativesOf, getExercise } from '../data/exercises';
import { deloadSets } from '../logic/adaptiveEngine';
import { INBODY_BASELINE } from '../data/inbody';
import type { DayId, RepRange } from '../data/types';
import { toISODate } from '../logic/dates';
import { isHonestySlot } from '../logic/honesty';
import { planSession } from '../logic/program';
import { cycleStatus, type Period } from '../logic/cycle';
import { suggestNext, type Effort, type SessionPerf, type Suggestion } from '../logic/progression';
import { isPersonalRecord } from '../logic/stats';
import {
  DEFAULT_SETTINGS,
  db,
  uid,
  type HabitLog,
  type HomeSession,
  type PilatesClass,
  type InBodyScan,
  type MachineSetting,
  type Measurement,
  type PainEvent,
  type Session,
  type SessionBlock,
  type SetLog,
  type Settings,
  type SlotState,
} from './schema';

// ───────────── Settings ─────────────

export async function getSettings(): Promise<Settings | undefined> {
  return db.settings.get('app');
}

export async function ensureSettings(today = toISODate(new Date())): Promise<Settings> {
  const s = await db.settings.get('app');
  if (s) return s;
  const fresh: Settings = { ...DEFAULT_SETTINGS, startDate: today };
  await db.settings.put(fresh);
  await seedBaseline();
  return fresh;
}

export async function updateSettings(patch: Partial<Omit<Settings, 'key'>>): Promise<void> {
  await db.settings.update('app', patch);
}

/** First InBody scan from the PDF, marked approximate (wrong height). */
export async function seedBaseline(): Promise<void> {
  if ((await db.inbody.count()) > 0) return;
  await db.inbody.put({
    id: 'baseline',
    date: INBODY_BASELINE.dateIso,
    weightKg: INBODY_BASELINE.weightKg,
    fatPct: INBODY_BASELINE.fatPct,
    muscleKg: INBODY_BASELINE.muscleKg,
    visceral: INBODY_BASELINE.visceral,
    approximate: true,
    note: 'تقريبي — الطول كان خطأ',
  });
}

export async function requestPersistence(): Promise<boolean> {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch {
    /* ignore */
  }
  return false;
}

// ───────────── Sessions ─────────────

export async function getActiveSession(): Promise<Session | undefined> {
  return db.sessions.where('status').equals('active').first();
}

async function honestyDoneInWeek(week: number): Promise<boolean> {
  const sessions = await db.sessions.where('week').equals(week).toArray();
  return sessions.some((s) => s.blocks.some((b) => b.type === 'lift' && b.slots.some((sl) => sl.honesty && !sl.skipped)));
}

export interface CreateSessionInput {
  dayId: DayId;
  date: string;
  week: number;
  light?: boolean;
  saturdayArms?: boolean;
}

export async function createSession(i: CreateSessionInput): Promise<Session> {
  const existing = await getActiveSession();
  if (existing) return existing;
  const light = i.light ?? false;
  const done = await honestyDoneInWeek(i.week);
  let honestyAssigned = false;
  const basePlan = planSession(i.dayId, i.week, { saturdayArms: i.saturdayArms });
  const plan = planSession(i.dayId, i.week, { light, saturdayArms: i.saturdayArms });
  const st0 = await db.settings.get('app');
  const deload = st0?.deloadWeek === i.week;
  const extra = new Set(st0?.extraSets ?? []);
  const preferAlt = new Set(st0?.preferAlt ?? []);
  const trim = new Set(st0?.trimSets ?? []);
  const machines = new Map((await db.machineSettings.toArray()).map((m) => [m.exerciseId, m.preferredAltId]));
  const used = { extra: [] as string[], alt: [] as string[], trim: [] as string[] };
  const blocks: SessionBlock[] = plan.map((b, bi) => {
    if (b.type === 'cardio') return { type: 'cardio', label: b.label, done: false };
    const base = basePlan[bi];
    const slots: SlotState[] = b.slots.map((sl, si) => {
      const eligible =
        b.label === 'main' &&
        !honestyAssigned &&
        isHonestySlot({ week: i.week, exerciseId: sl.exerciseId, light: false, isAlternative: false, doneThisWeek: done });
      if (eligible) honestyAssigned = true;
      const baseSets = base?.type === 'lift' ? (base.slots[si]?.prescription.sets ?? sl.prescription.sets) : sl.prescription.sets;
      // Accepted smart decisions: one extra set, the alternative machine, or a 40% lighter deload week.
      const addSet = !deload && b.label === 'main' && extra.has(sl.exerciseId);
      if (addSet) used.extra.push(sl.exerciseId);
      const altId =
        !deload && preferAlt.has(sl.exerciseId)
          ? (
              alternativesOf(getExercise(sl.exerciseId)).find((a) => a.id === machines.get(sl.exerciseId)) ??
              alternativesOf(getExercise(sl.exerciseId))[0]
            )?.id
          : undefined;
      if (altId) used.alt.push(sl.exerciseId);
      const trimIt = !deload && !addSet && b.label === 'main' && trim.has(sl.exerciseId) && sl.prescription.sets > 2;
      if (trimIt) used.trim.push(sl.exerciseId);
      const sets0 = sl.prescription.sets + (addSet ? 1 : 0) - (trimIt ? 1 : 0);
      return {
        exerciseId: sl.exerciseId,
        position: sl.position,
        baseSets: addSet ? baseSets + 1 : trimIt ? Math.max(1, baseSets - 1) : baseSets,
        sets: deload ? deloadSets(sets0) : sets0,
        ...(altId ? { altId } : {}),
        reps: sl.prescription.reps,
        effort: sl.prescription.effort,
        heavy: sl.prescription.heavy,
        useAlt: !!altId,
        skipped: false,
        later: false,
        painStopped: false,
        learnDone: false,
        honestyEligible: eligible,
        honesty: eligible && !light,
      };
    });
    return { type: 'lift', label: b.label, slots, order: slots.map((_, idx) => idx) };
  });
  const st = await db.settings.get('app');
  const onPeriod = !!st?.cycleTracking && cycleStatus(await db.periods.toArray(), i.date).onPeriod;
  const s: Session = {
    period: onPeriod || undefined,
    id: uid(),
    date: i.date,
    dayId: i.dayId,
    week: i.week,
    startedAt: Date.now(),
    status: 'active',
    light,
    blocks,
    blockIndex: 0,
    cursor: 0,
    warmupDone: false,
  };
  await db.sessions.put(s);
  if (used.extra.length || used.alt.length || used.trim.length) {
    await updateSettings({
      extraSets: (st0?.extraSets ?? []).filter((x) => !used.extra.includes(x)),
      preferAlt: (st0?.preferAlt ?? []).filter((x) => !used.alt.includes(x)),
      trimSets: (st0?.trimSets ?? []).filter((x) => !used.trim.includes(x)),
    });
  }
  return s;
}

/** «رحتي النادي يوم X» — a past day marked by hand, with no sets logged. */
export async function markDayDone(i: { date: string; dayId: DayId; week: number }): Promise<Session> {
  const noon = new Date(`${i.date}T12:00:00`).getTime();
  const s: Session = {
    id: uid(),
    date: i.date,
    dayId: i.dayId,
    week: i.week,
    startedAt: noon,
    finishedAt: noon,
    status: 'done',
    light: false,
    blocks: [],
    blockIndex: 0,
    cursor: 0,
    warmupDone: true,
    manual: true,
  };
  await db.sessions.put(s);
  return s;
}

export async function saveSession(s: Session): Promise<void> {
  await db.sessions.put(s);
}

export async function getSession(id: string): Promise<Session | undefined> {
  return db.sessions.get(id);
}

/** Toggle «يوم خفيف»: one set fewer per exercise, honesty test hidden. */
export function applyLight(s: Session, light: boolean): Session {
  return {
    ...s,
    light,
    blocks: s.blocks.map((b) =>
      b.type !== 'lift'
        ? b
        : {
            ...b,
            slots: b.slots.map((sl) => ({
              ...sl,
              sets: light ? Math.max(1, sl.baseSets - 1) : sl.baseSets,
              honesty: sl.honestyEligible && !light,
            })),
          },
    ),
  };
}

export async function finishSession(id: string): Promise<void> {
  await db.sessions.update(id, { status: 'done', finishedAt: Date.now(), restEndsAt: undefined });
}

export async function discardSessionIfEmpty(id: string): Promise<boolean> {
  const n = await db.sets.where('sessionId').equals(id).count();
  if (n === 0) {
    await db.sessions.delete(id);
    return true;
  }
  return false;
}

// ───────────── Sets ─────────────

export interface LogSetInput {
  session: Session;
  blockIndex: number;
  slotIndex: number;
  setIndex: number;
  exerciseId: string;
  slotExerciseId: string;
  weight: number;
  reps: number;
  isAlternative: boolean;
  kind: 'work' | 'learn';
  honestyExtra?: number;
}

export async function logSet(i: LogSetInput): Promise<SetLog> {
  const prev = await db.sets
    .where('exerciseId')
    .equals(i.exerciseId)
    .filter((x) => x.kind === 'work' && x.sessionId !== i.session.id)
    .toArray();
  const log: SetLog = {
    id: uid(),
    sessionId: i.session.id,
    date: i.session.date,
    exerciseId: i.exerciseId,
    slotExerciseId: i.slotExerciseId,
    blockIndex: i.blockIndex,
    slotIndex: i.slotIndex,
    setIndex: i.setIndex,
    weight: i.weight,
    reps: i.reps,
    isAlternative: i.isAlternative,
    kind: i.kind,
    honestyExtra: i.honestyExtra,
    isPR: i.kind === 'work' && isPersonalRecord(prev, i),
    timestamp: Date.now(),
  };
  await db.sets.put(log);
  return log;
}

export async function setEffort(setId: string, effort: Effort | undefined): Promise<void> {
  await db.sets.update(setId, { effort });
}

export async function deleteSet(id: string): Promise<void> {
  await db.sets.delete(id);
}

export async function setsForSession(sessionId: string): Promise<SetLog[]> {
  return db.sets.where('sessionId').equals(sessionId).sortBy('timestamp');
}

/** Work sets for an exercise grouped into SessionPerf (oldest → newest). */
export async function historyFor(exerciseId: string, excludeSessionId?: string): Promise<SessionPerf[]> {
  const sets = (await db.sets.where('exerciseId').equals(exerciseId).toArray()).filter(
    (x) => x.kind === 'work' && x.sessionId !== excludeSessionId,
  );
  if (!sets.length) return [];
  const bySession = new Map<string, SetLog[]>();
  for (const s of sets) bySession.set(s.sessionId, [...(bySession.get(s.sessionId) ?? []), s]);
  const sessions = await db.sessions.bulkGet([...bySession.keys()]);
  const out: (SessionPerf & { ts: number })[] = [];
  for (const sess of sessions) {
    if (!sess) continue;
    const ss = (bySession.get(sess.id) ?? []).sort((a, b) => a.setIndex - b.setIndex);
    const first = ss[0]!;
    const block = sess.blocks[first.blockIndex];
    const slot = block?.type === 'lift' ? block.slots[first.slotIndex] : undefined;
    const range: RepRange = slot?.reps ?? [10, 12];
    out.push({
      date: sess.date,
      ts: sess.startedAt,
      sets: ss.map((x) => ({ weight: x.weight, reps: x.reps, effort: x.effort })),
      repsRange: range,
      plannedSets: slot?.sets ?? ss.length,
      excluded: sess.light || !!sess.period || !!slot?.painStopped || !!slot?.painFlag,
      honestyExtra: ss.find((x) => x.honestyExtra !== undefined)?.honestyExtra,
    });
  }
  return out.sort((a, b) => a.ts - b.ts).map(({ ts: _ts, ...rest }) => rest);
}

export async function suggestionFor(exerciseId: string, nextRange: RepRange, excludeSessionId?: string): Promise<Suggestion> {
  const ex = getExercise(exerciseId);
  const [history, ms] = await Promise.all([historyFor(exerciseId, excludeSessionId), db.machineSettings.get(exerciseId)]);
  return suggestNext({
    history,
    stepKg: ex.stepKg,
    nextRange,
    startKg: ex.startKg,
    machineMinJumpKg: ms?.minJumpKg,
  });
}

/** Last time's top set: «المرة اللي فاتت: 15 كجم × 12». */
export async function lastPerformance(
  exerciseId: string,
  excludeSessionId?: string,
): Promise<{ weight: number; reps: number; date: string } | undefined> {
  const h = await historyFor(exerciseId, excludeSessionId);
  const last = h.at(-1);
  if (!last) return undefined;
  const top = last.sets.reduce((a, b) => (b.weight > a.weight || (b.weight === a.weight && b.reps > a.reps) ? b : a));
  return { weight: top.weight, reps: top.reps, date: last.date };
}

export async function sessionsWithExercise(exerciseId: string): Promise<number> {
  const sets = await db.sets.where('exerciseId').equals(exerciseId).toArray();
  return new Set(sets.map((s) => s.sessionId)).size;
}

// ───────────── Machine settings ─────────────

export async function getMachineSetting(exerciseId: string): Promise<MachineSetting | undefined> {
  return db.machineSettings.get(exerciseId);
}

export async function saveMachineSetting(m: Omit<MachineSetting, 'updatedAt'>): Promise<void> {
  await db.machineSettings.put({ ...m, updatedAt: Date.now() });
}

// ───────────── Pain ─────────────

export async function logPain(e: Omit<PainEvent, 'id' | 'timestamp'>): Promise<PainEvent> {
  const ev: PainEvent = { ...e, id: uid(), timestamp: Date.now() };
  await db.pain.put(ev);
  return ev;
}

export async function updatePainAction(id: string, action: PainEvent['action']): Promise<void> {
  await db.pain.update(id, { action });
}

// ───────────── Body & habits ─────────────

export async function saveMeasurement(m: Omit<Measurement, 'id'> & { id?: string }): Promise<Measurement> {
  const rec: Measurement = { ...m, id: m.id ?? uid() };
  await db.measurements.put(rec);
  return rec;
}

export async function deleteMeasurement(id: string): Promise<void> {
  await db.measurements.delete(id);
}

export async function saveInBody(s: Omit<InBodyScan, 'id'> & { id?: string }): Promise<InBodyScan> {
  const rec: InBodyScan = { ...s, id: s.id ?? uid() };
  await db.inbody.put(rec);
  return rec;
}

export async function deleteInBody(id: string): Promise<void> {
  await db.inbody.delete(id);
}

export async function getHabit(date: string): Promise<HabitLog> {
  return (await db.habits.get(date)) ?? { date };
}

export async function saveHabit(h: HabitLog): Promise<void> {
  await db.habits.put(h);
}

// ───────────── Home (bodyweight) workouts ─────────────

/** Saves a finished home session and ticks today's «تمرين» habit. */
export async function saveHomeSession(s: HomeSession): Promise<void> {
  await db.transaction('rw', db.homeSessions, db.habits, async () => {
    await db.homeSessions.put(s);
    const h = (await db.habits.get(s.date)) ?? { date: s.date };
    await db.habits.put({ ...h, training: true });
  });
}

/** Logs a pilates class and ticks that day's «تمرين» habit. It is an extra: the gym sequence is untouched. */
export async function savePilatesClass(c: Omit<PilatesClass, 'id' | 'loggedAt'>): Promise<{ row: PilatesClass; hadTraining: boolean }> {
  const row: PilatesClass = { ...c, id: uid(), loggedAt: Date.now() };
  let hadTraining = false;
  await db.transaction('rw', db.classes, db.habits, async () => {
    await db.classes.put(row);
    const h = (await db.habits.get(c.date)) ?? { date: c.date };
    hadTraining = !!h.training;
    await db.habits.put({ ...h, training: true });
  });
  return { row, hadTraining };
}

/** Removes a class (undo or a wrong entry). Clears the «تمرين» tick only if this class was what set it. */
export async function deletePilatesClass(id: string, restoreTraining = false): Promise<void> {
  await db.transaction('rw', db.classes, db.habits, async () => {
    const c = await db.classes.get(id);
    await db.classes.delete(id);
    if (c && restoreTraining) {
      const others = await db.classes.where('date').equals(c.date).count();
      const h = await db.habits.get(c.date);
      if (h && !others) await db.habits.put({ ...h, training: false });
    }
  });
}

export async function deleteHomeSession(id: string): Promise<void> {
  await db.homeSessions.delete(id);
}

// ───────────── Cycle (private, opt-in) ─────────────

export async function startPeriod(date: string): Promise<Period> {
  const p: Period = { id: uid(), start: date };
  await db.periods.put(p);
  return p;
}

export async function endPeriod(id: string, date: string): Promise<void> {
  await db.periods.update(id, { end: date });
}

export async function deletePeriod(id: string): Promise<void> {
  await db.periods.delete(id);
}

export async function putPeriod(p: Period): Promise<void> {
  await db.periods.put(p);
}

// ───────────── Delete a session (e.g. a trial run) with undo ─────────────

export interface SessionSnapshot {
  session: Session;
  sets: SetLog[];
  pain: PainEvent[];
}

/** Removes a session with its sets and pain events. Returns a snapshot for undo. */
export async function deleteSession(id: string): Promise<SessionSnapshot | null> {
  return db.transaction('rw', db.sessions, db.sets, db.pain, async () => {
    const session = await db.sessions.get(id);
    if (!session) return null;
    const sets = await db.sets.where('sessionId').equals(id).toArray();
    const pain = await db.pain.where('sessionId').equals(id).toArray();
    await db.sets.bulkDelete(sets.map((s) => s.id));
    await db.pain.bulkDelete(pain.map((p) => p.id));
    await db.sessions.delete(id);
    return { session, sets, pain };
  });
}

export async function restoreSession(s: SessionSnapshot): Promise<void> {
  await db.transaction('rw', db.sessions, db.sets, db.pain, async () => {
    await db.sessions.put(s.session);
    if (s.sets.length) await db.sets.bulkPut(s.sets);
    if (s.pain.length) await db.pain.bulkPut(s.pain);
  });
}

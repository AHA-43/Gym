import type { EngineData } from '../db/engine';
import { DEFAULT_SETTINGS, type HabitLog, type Session, type SessionBlock, type SetLog } from '../db/schema';
import { addDays } from '../logic/dates';
import { planSession } from '../logic/program';
import type { Effort } from '../logic/progression';
import type { DayId } from './types';

/**
 * Six weeks of believable training data with stories planted in it, so every part of the predictive
 * engine can be checked at once (deterministic: no Math.random, same output every time):
 *
 *  • hip-thrust   — star exercise: +2.5 kg every week, comfortable                → high SFR
 *  • leg-press    — flat at 80 kg, always max effort, reps collapse across sets    → low SFR («بدّليه»)
 *  • chest-press  — progressed 3 weeks, then effort climbs while strength falls    → fatigue forecast
 *  • low-carb day before a session → ~8% weaker (the cross-domain finding)
 *  • body weight dropped for 4 weeks, then sat flat for 2 (calories 1700, goal cut) → calorie advice
 */
const WEEKS = 6;
const SESSION_OFFSETS: readonly [DayId, number][] = [
  ['A', 0],
  ['B', 1],
  ['C', 3],
  ['D', 5],
];

interface Prog {
  w: readonly number[];
  reps: readonly number[];
  eff: readonly Effort[];
  /** Reps per set (fixed pattern) instead of `reps[week]` for all sets. */
  setReps?: readonly number[];
}
const E3: Effort = '3+';
const E2: Effort = '1-2';
const E0: Effort = '0';
const same = <T>(x: T): readonly T[] => Array<T>(WEEKS).fill(x);

const PROG: Record<string, Prog> = {
  'hip-thrust': { w: [40, 42.5, 45, 47.5, 50, 52.5], reps: [12, 11, 12, 11, 12, 11], eff: [E3, E3, E2, E3, E3, E3] },
  'leg-curl': { w: [30, 30, 32.5, 32.5, 32.5, 35], reps: [12, 13, 12, 13, 12, 13], eff: same(E2) },
  'lat-pulldown': { w: [35, 35, 37.5, 37.5, 40, 40], reps: [11, 10, 12, 10, 12, 10], eff: same(E2) },
  'chest-press': { w: [25, 27.5, 30, 30, 30, 30], reps: [11, 11, 12, 12, 11, 10], eff: [E3, E3, E3, E2, E2, E0] },
  'triceps-pushdown': { w: [20, 20, 22.5, 22.5, 22.5, 25], reps: same(13), eff: same(E3) },
  'seated-cable-row': { w: [35, 35, 37.5, 37.5, 37.5, 40], reps: [11, 10, 12, 10, 12, 10], eff: same(E2) },
  'shoulder-press': { w: [20, 20, 20, 22.5, 22.5, 25], reps: [11, 12, 10, 11, 12, 10], eff: same(E2) },
  'lateral-raise': { w: [15, 15, 15, 17.5, 17.5, 17.5], reps: [14, 15, 15, 12, 13, 14], eff: same(E3) },
  'biceps-curl': { w: [20, 20, 20, 22.5, 22.5, 22.5], reps: [13, 14, 12, 13, 14, 12], eff: same(E3) },
  'leg-press': { w: same(80), reps: same(10), eff: same(E0), setReps: [12, 10, 8] },
  'hip-abduction': { w: [40, 40, 40, 42.5, 42.5, 42.5], reps: same(18), eff: same(E2) },
  'close-grip-pulldown': { w: [35, 35, 37.5, 37.5, 37.5, 40], reps: [11, 12, 10, 11, 12, 10], eff: same(E2) },
};

function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const dt = (date: string, h = 10) => Date.parse(`${date}T${String(h).padStart(2, '0')}:00:00`);

export interface Seed6 {
  data: EngineData;
  today: string;
  week: number;
}

/** `today` is the day AFTER the last seeded day (the day she opens the app). */
export function seed6Weeks(today = '2026-12-14'): Seed6 {
  const rand = rng(43);
  const start = addDays(today, -7 * WEEKS);
  const sessions: Session[] = [];
  const sets: SetLog[] = [];
  const lowCarbDates = new Set<string>(); // days whose NEXT day is a weak session
  let liftIdx = 0;

  for (let wk = 0; wk < WEEKS; wk++) {
    for (const [dayId, off] of SESSION_OFFSETS) {
      const date = addDays(start, wk * 7 + off);
      const id = `seed-${wk}-${dayId}`;
      const plan = planSession(dayId, wk + 1);
      const blocks: SessionBlock[] = plan.map((b) =>
        b.type === 'cardio'
          ? { type: 'cardio', label: b.label, done: true, minutes: wk % 2 ? 40 : 30, mode: wk % 2 ? 'steady' : 'intervals' }
          : {
              type: 'lift',
              label: b.label,
              order: b.slots.map((_, i) => i),
              slots: b.slots.map((sl) => ({
                exerciseId: sl.exerciseId,
                position: sl.position,
                baseSets: sl.prescription.sets,
                sets: sl.prescription.sets,
                reps: sl.prescription.reps,
                effort: sl.prescription.effort,
                heavy: sl.prescription.heavy,
                useAlt: false,
                skipped: false,
                later: false,
                painStopped: false,
                learnDone: true,
                honesty: false,
                honestyEligible: false,
              })),
            },
      );
      const startedAt = dt(date);
      sessions.push({
        id,
        date,
        dayId,
        week: wk + 1,
        startedAt,
        finishedAt: startedAt + 3_000_000,
        status: 'done',
        light: false,
        blocks,
        blockIndex: blocks.length,
        cursor: 0,
        warmupDone: true,
        stretchDone: wk % 2 === 0,
      });
      if (dayId === 'D') continue;

      // deterministic: ~40% of lifting days follow a low-carb day
      const low = (liftIdx * 5 + 2) % 7 < 3;
      liftIdx++;
      if (low) lowCarbDates.add(addDays(date, -1));
      blocks.forEach((b, bi) => {
        if (b.type !== 'lift') return;
        b.slots.forEach((sl, si) => {
          const p = PROG[sl.exerciseId];
          if (!p) return;
          const repsBase = p.reps[wk]!;
          for (let i = 0; i < sl.sets; i++) {
            let reps = p.setReps ? p.setReps[i]! : repsBase - (i === sl.sets - 1 && !p.setReps ? 1 : 0);
            let effort = p.eff[wk]!;
            if (low) {
              reps = Math.max(5, reps - 2);
              effort = effort === E3 ? E2 : E0;
            }
            sets.push({
              id: `${id}-${sl.exerciseId}-${i}`,
              sessionId: id,
              date,
              exerciseId: sl.exerciseId,
              slotExerciseId: sl.exerciseId,
              blockIndex: bi,
              slotIndex: si,
              setIndex: i,
              weight: p.w[wk]!,
              reps,
              effort,
              isAlternative: false,
              kind: 'work',
              timestamp: startedAt + i * 120_000,
            });
          }
        });
      });
    }
  }

  const habits: HabitLog[] = [];
  const totalDays = 7 * WEEKS;
  for (let d = 0; d < totalDays; d++) {
    const date = addDays(start, d);
    const weighIn = d % 7 !== 3 && d % 7 !== 6; // 5 of 7 days
    const trend = d < 28 ? 62 - (0.35 / 7) * d : 62 - 1.4;
    const low = lowCarbDates.has(date);
    habits.push({
      date,
      weightKg: weighIn ? Math.round((trend + (rand() - 0.5) * 0.5) * 10) / 10 : undefined,
      kcal: Math.round(1700 + (rand() - 0.5) * 120),
      carbsG: Math.round(low ? 120 + rand() * 20 : 185 + rand() * 50),
      proteinG: Math.round(92 + rand() * 20),
      steps: Math.round(6500 + (rand() - 0.5) * 3000),
      sleep: rand() > 0.15,
      energy: 'ok',
    });
  }

  return {
    today,
    week: WEEKS + 1,
    data: {
      settings: { ...DEFAULT_SETTINGS, startDate: start, onboarded: true, goal: 'cut', kcalTarget: 1700 },
      sessions,
      sets,
      habits,
      painTimestamps: [],
      machineJumps: {},
    },
  };
}

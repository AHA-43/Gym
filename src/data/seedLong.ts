import type { EngineData } from '../db/engine';
import { DEFAULT_SETTINGS, type HabitLog, type Session, type SessionBlock, type SetLog } from '../db/schema';
import { addDays } from '../logic/dates';
import { planSession } from '../logic/program';
import type { DayId } from './types';

const OFFSETS: readonly [DayId, number][] = [
  ['A', 0],
  ['B', 1],
  ['C', 3],
  ['D', 5],
];

/**
 * Deterministic long-run fixture (1 week … 1 year): steady 4 sessions/week, slow progression that
 * flattens after week 12, daily habits. For stability/performance tests of the engines — not a story.
 */
export function seedLongRun(weeks: number, today = '2027-12-14'): { data: EngineData; today: string; week: number } {
  const start = addDays(today, -7 * weeks);
  const sessions: Session[] = [];
  const sets: SetLog[] = [];
  for (let wk = 0; wk < weeks; wk++) {
    for (const [dayId, off] of OFFSETS) {
      const date = addDays(start, wk * 7 + off);
      const id = `long-${wk}-${dayId}`;
      const plan = planSession(dayId, Math.min(wk + 1, 12));
      const blocks: SessionBlock[] = plan.map((b) =>
        b.type === 'cardio'
          ? { type: 'cardio', label: b.label, done: true, minutes: 30, mode: 'steady' }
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
      const startedAt = Date.parse(`${date}T10:00:00`);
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
        stretchDone: false,
      });
      blocks.forEach((b, bi) => {
        if (b.type !== 'lift') return;
        b.slots.forEach((sl, si) => {
          const base = 20 + (sl.exerciseId.length % 7) * 5;
          const w = base + 2.5 * Math.floor(Math.min(wk, 24) / 2);
          for (let i = 0; i < sl.sets; i++) {
            sets.push({
              id: `${id}-${sl.exerciseId}-${i}`,
              sessionId: id,
              date,
              exerciseId: sl.exerciseId,
              slotExerciseId: sl.exerciseId,
              blockIndex: bi,
              slotIndex: si,
              setIndex: i,
              weight: w,
              reps: 10 + ((wk + i) % 3),
              effort: '1-2',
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
  for (let d = 0; d < 7 * weeks; d++) {
    habits.push({
      date: addDays(start, d),
      weightKg: 62 + ((d * 7) % 5) / 10,
      kcal: 1700 + ((d * 13) % 100),
      carbsG: 180,
      proteinG: 95,
      steps: 7000,
      sleep: d % 6 !== 0,
      energy: 'ok',
    });
  }
  return {
    today,
    week: weeks + 1,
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

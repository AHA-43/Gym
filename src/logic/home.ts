import { HOME_EXERCISES, HOME_WORKOUTS, type HomeExercise, type HomeWorkout } from '../data/home';
import type { DayId, RepRange } from '../data/types';
import { phaseForWeek } from './program';

/** Phase 1–3 for any week (before the program / after it clamp to the ends). */
const phaseOf = (week: number): number => phaseForWeek(week)?.id ?? (week > 12 ? 3 : 1);

export interface HomePrescription {
  sets: number;
  /** Reps range, or [secs, secs] for a hold. */
  target: RepRange;
  unit: 'reps' | 'secs';
  perSide: boolean;
  restSecs: number;
}

/**
 * Prescription grows with the program phase (1–3): +2 reps per phase, +10 s per
 * phase for holds. Sets: 2 → 3. A light day (period / low energy) removes one set.
 */
export function homePrescription(ex: HomeExercise, week: number, light = false): HomePrescription {
  const phase = Math.min(3, Math.max(1, phaseOf(week)));
  const grow = phase - 1;
  const [lo, hi] = ex.base;
  const target: RepRange = ex.mode === 'hold' ? [lo + 10 * grow, hi + 10 * grow] : [lo + 2 * grow, hi + 2 * grow];
  const base = phase === 1 ? 2 : 3;
  return {
    sets: Math.max(1, light ? base - 1 : base),
    target,
    unit: ex.mode === 'hold' ? 'secs' : 'reps',
    perSide: !!ex.perSide,
    restSecs: ex.mode === 'hold' ? 40 : 45,
  };
}

/** Which home workout fits the gym schedule: legs on A/C days, upper on B, quick otherwise. */
export function suggestedHomeWorkout(dayId: DayId | null): HomeWorkout {
  const id = dayId === 'A' || dayId === 'C' ? 'legs' : dayId === 'B' ? 'upper' : 'quick';
  return HOME_WORKOUTS.find((w) => w.id === id)!;
}

/** Rough duration in minutes: ~40 s per set (or the hold time) + rest. */
export function homeMinutes(w: HomeWorkout, week: number, light = false): number {
  let secs = 5 * 60; // warm-up + setup
  for (const id of w.exerciseIds) {
    const ex = HOME_EXERCISES[id]!;
    const rx = homePrescription(ex, week, light);
    const work = (ex.mode === 'hold' ? rx.target[1] : 40) * (rx.perSide ? 2 : 1);
    secs += rx.sets * (work + rx.restSecs);
  }
  return Math.round(secs / 60 / 5) * 5;
}

/** Next target hint from last time's reps. */
export function homeHint(last: readonly number[] | undefined, target: RepRange): 'first' | 'repeat' | 'progress' {
  if (!last || last.length === 0) return 'first';
  return last.every((r) => r >= target[1]) ? 'progress' : 'repeat';
}

/** Pre-filled reps for a set: last time's best, clamped to something sensible; else the low end. */
export function prefillReps(last: readonly number[] | undefined, target: RepRange): number {
  if (!last || last.length === 0) return target[0];
  return Math.min(target[1], Math.max(1, Math.max(...last)));
}

export interface HomeSetLog {
  exerciseId: string;
  setIndex: number;
  /** reps, or seconds held. */
  value: number;
}

export function homeTotals(sets: readonly HomeSetLog[]): { sets: number; reps: number; holdSecs: number } {
  let reps = 0;
  let holdSecs = 0;
  for (const s of sets) {
    if (HOME_EXERCISES[s.exerciseId]?.mode === 'hold') holdSecs += s.value;
    else reps += s.value;
  }
  return { sets: sets.length, reps, holdSecs };
}

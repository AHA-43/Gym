/** Peak-end rule: people remember the best moment and the last one. We craft both. */

export interface PeakSet {
  exerciseId: string;
  weight: number;
  reps: number;
  isPR?: boolean;
}

export type Peak =
  | { kind: 'pr'; exerciseId: string; weight: number; reps: number }
  | { kind: 'heaviest'; exerciseId: string; weight: number; reps: number }
  | null;

const load = (s: PeakSet) => s.weight * s.reps;

/** The session's high point: the biggest record if there is one, else the heaviest work set. */
export function pickPeak(sets: readonly PeakSet[]): Peak {
  if (sets.length === 0) return null;
  const prs = sets.filter((s) => s.isPR);
  const pool = prs.length ? prs : sets;
  const best = pool.reduce((a, b) => (load(b) > load(a) ? b : a));
  if (best.weight <= 0) return null;
  return { kind: prs.length ? 'pr' : 'heaviest', exerciseId: best.exerciseId, weight: best.weight, reps: best.reps };
}

/** True exactly once: when the count of finished sets crosses the half-way mark. */
export function halfwayReached(before: number, after: number, total: number): boolean {
  if (total < 6) return false;
  const half = Math.ceil(total / 2);
  return before < half && after >= half;
}

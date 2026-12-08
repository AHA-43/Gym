/**
 * «عندك هدية مني» — shown when a session has a really strong record:
 * a new record whose weight is 20%+ above the previous best of that exercise,
 * or new records on 3+ different exercises in one session.
 * (Only real records count: the first time on an exercise is never a record.)
 */
export const GIFT_JUMP = 1.2;
export const GIFT_MIN_EXERCISES = 3;

export function isBigRecord(
  sets: readonly { exerciseId: string; weight: number; isPR?: boolean }[],
  /** Best weight of each exercise before this session. */
  prevBest: Readonly<Record<string, number>>,
): boolean {
  const prs = sets.filter((s) => s.isPR);
  if (new Set(prs.map((s) => s.exerciseId)).size >= GIFT_MIN_EXERCISES) return true;
  return prs.some((s) => {
    const prev = prevBest[s.exerciseId] ?? 0;
    return prev > 0 && s.weight >= prev * GIFT_JUMP;
  });
}

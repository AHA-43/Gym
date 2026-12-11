import { describe, expect, it } from 'vitest';
import { seedLongRun } from '../data/seedLong';
import { computeRecs } from './engine';

describe('engines over long histories (1 week → 1 year)', () => {
  for (const weeks of [1, 6, 13, 26, 52]) {
    it(`${weeks} weeks: runs fast, never throws, no stale/duplicate recs`, () => {
      const { data, today, week } = seedLongRun(weeks);
      const t0 = performance.now();
      const recs = computeRecs(data, { today, nowMs: Date.parse(`${today}T09:00:00`), week, nextDayId: 'A' }, { includeHidden: true });
      const ms = performance.now() - t0;
      expect(ms).toBeLessThan(3000);
      const ids = recs.map((r) => r.id);
      expect(new Set(ids).size).toBe(ids.length);
      const perExercise = recs.filter((r) => r.exerciseId).map((r) => r.exerciseId);
      expect(new Set(perExercise).size).toBe(perExercise.length);
      for (const r of recs) expect(r.why).toBeTruthy();
    });
  }
});

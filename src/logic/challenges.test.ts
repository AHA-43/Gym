import { describe, expect, it } from 'vitest';
import { CHALLENGES, challengeFor, challengeProgress } from './challenges';

describe('weekly challenges', () => {
  it('rotates weekly and is stable within a week', () => {
    const a = challengeFor('2026-11-29');
    const b = challengeFor('2026-12-06');
    expect(a.id).not.toBe(b.id);
    expect(challengeFor('2026-11-29').id).toBe(a.id);
    const ids = new Set(
      Array.from({ length: CHALLENGES.length }, (_, k) => challengeFor(`2027-01-${String(3 + 7 * k).padStart(2, '0')}`).id),
    );
    expect(ids.size).toBeGreaterThan(1);
  });
  it('progress is capped and marks done', () => {
    const water = CHALLENGES.find((c) => c.id === 'water')!;
    const days = Array.from({ length: 6 }, () => ({ waterOk: true, steps: 0, protein: false, sleep: false }));
    expect(challengeProgress(water, { days, trainingDays: 0, prs: 0 })).toEqual({ current: 5, done: true });
    const pr = CHALLENGES.find((c) => c.id === 'pr')!;
    expect(challengeProgress(pr, { days: [], trainingDays: 0, prs: 0 })).toEqual({ current: 0, done: false });
  });
});

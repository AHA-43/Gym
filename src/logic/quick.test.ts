import { describe, expect, it } from 'vitest';
import { quickReps, quickWeights } from './quick';

describe('quick picks', () => {
  it('weights: anchors on last time, never repeats the current value, stays ≥ 0, max 6', () => {
    const w = quickWeights(40, 40, 2.5);
    expect(w).not.toContain(40);
    expect(w.length).toBeLessThanOrEqual(6);
    expect(w).toEqual([...w].sort((a, b) => a - b));
    expect(Math.min(...quickWeights(3, 2.5, 2.5))).toBeGreaterThanOrEqual(0);
    expect(quickWeights(40, 37.5, 2.5)).toContain(37.5);
  });
  it('reps: bottom, middle, top of the range', () => {
    expect(quickReps(10, [8, 12])).toEqual([8, 12, 14]);
    expect(quickReps(8, [8, 8])).toEqual([10]);
  });
});

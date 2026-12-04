import { describe, expect, it } from 'vitest';
import { nearestMilestone, remainingAr } from './gradient';

const m = (id: string, current: number, target: number, unlocked = false) => ({ a: id, unlocked, current, target });

describe('nearestMilestone', () => {
  it('picks the highest ratio among locked ones', () => {
    const n = nearestMilestone([m('a', 1, 10), m('b', 2, 3), m('c', 3, 3, true)]);
    expect(n).toMatchObject({ a: 'b', remaining: 1, pct: 67 });
  });
  it('breaks ties by fewest remaining', () => {
    expect(nearestMilestone([m('a', 5, 10), m('b', 1, 2)])!.a).toBe('b');
  });
  it('returns null when everything is unlocked', () => {
    expect(nearestMilestone([m('a', 3, 3, true)])).toBeNull();
    expect(nearestMilestone([])).toBeNull();
  });
});

describe('remainingAr', () => {
  const n = { one: 'حصة وحدة', two: 'حصتين', few: 'حصص', many: 'حصة' };
  it('handles Arabic plurals', () => {
    expect(remainingAr(1, n)).toBe('باقي حصة وحدة');
    expect(remainingAr(2, n)).toBe('باقي حصتين');
    expect(remainingAr(5, n)).toBe('باقي 5 حصص');
    expect(remainingAr(12, n)).toBe('باقي 12 حصة');
    expect(remainingAr(0, n)).toBe('');
  });
});

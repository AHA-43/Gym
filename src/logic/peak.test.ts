import { describe, expect, it } from 'vitest';
import { halfwayReached, pickPeak } from './peak';

describe('pickPeak', () => {
  it('prefers a record over a heavier non-record', () => {
    const p = pickPeak([
      { exerciseId: 'a', weight: 100, reps: 10 },
      { exerciseId: 'b', weight: 30, reps: 10, isPR: true },
    ]);
    expect(p).toMatchObject({ kind: 'pr', exerciseId: 'b' });
  });
  it('among records picks the biggest load; else the heaviest set', () => {
    expect(
      pickPeak([
        { exerciseId: 'a', weight: 20, reps: 10, isPR: true },
        { exerciseId: 'b', weight: 40, reps: 10, isPR: true },
      ]),
    ).toMatchObject({ exerciseId: 'b' });
    expect(
      pickPeak([
        { exerciseId: 'a', weight: 20, reps: 10 },
        { exerciseId: 'c', weight: 25, reps: 8 },
      ]),
    ).toMatchObject({ kind: 'heaviest', exerciseId: 'a' });
  });
  it('nothing to celebrate without weighted sets', () => {
    expect(pickPeak([])).toBeNull();
    expect(pickPeak([{ exerciseId: 'a', weight: 0, reps: 15 }])).toBeNull();
  });
});

describe('halfwayReached', () => {
  it('fires once when crossing the middle', () => {
    expect(halfwayReached(6, 7, 16)).toBe(false);
    expect(halfwayReached(7, 8, 16)).toBe(true);
    expect(halfwayReached(8, 9, 16)).toBe(false);
    expect(halfwayReached(7, 8, 15)).toBe(true); // ceil(15/2) = 8
  });
  it('short sessions skip it', () => {
    expect(halfwayReached(1, 2, 4)).toBe(false);
  });
});

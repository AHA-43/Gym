import { describe, expect, it } from 'vitest';
import { isBigRecord } from './gift';

const pr = (exerciseId: string, weight: number) => ({ exerciseId, weight, isPR: true });

describe('isBigRecord', () => {
  it('no records, no gift', () => {
    expect(isBigRecord([{ exerciseId: 'a', weight: 50 }], { a: 10 })).toBe(false);
    expect(isBigRecord([], {})).toBe(false);
  });
  it('a small step up is not enough', () => {
    expect(isBigRecord([pr('a', 12)], { a: 10 })).toBe(true); // exactly +20%
    expect(isBigRecord([pr('a', 11.5)], { a: 10 })).toBe(false);
  });
  it('a jump of 20%+ over the previous best is', () => {
    expect(isBigRecord([pr('a', 15)], { a: 12.5 })).toBe(true);
    expect(isBigRecord([pr('a', 14)], { a: 12.5 })).toBe(false);
  });
  it('records on 3 different exercises in one session are', () => {
    expect(isBigRecord([pr('a', 11), pr('b', 11), pr('c', 11)], { a: 10, b: 10, c: 10 })).toBe(true);
    expect(isBigRecord([pr('a', 11), pr('a', 11), pr('b', 11)], { a: 10, b: 10 })).toBe(false);
  });
  it('no previous best means no jump', () => {
    expect(isBigRecord([pr('a', 50)], {})).toBe(false);
  });
});

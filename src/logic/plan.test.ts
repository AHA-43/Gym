import { describe, expect, it } from 'vitest';
import { defaultPlan, hourAr, planSentence } from './plan';

describe('plan', () => {
  it('formats hours in 12h Arabic', () => {
    expect(hourAr(0)).toBe('12 ص');
    expect(hourAr(5)).toBe('5 ص');
    expect(hourAr(12)).toBe('12 م');
    expect(hourAr(17)).toBe('5 م');
  });
  it('builds the if-then sentence', () => {
    expect(planSentence(defaultPlan())).toBe('لو خلصت دوامي، أروح النادي الساعة 5 م');
    expect(planSentence({ cue: 'after-wake', place: 'home', hour: 6 })).toBe('لو صحيت، أتمرن في البيت الساعة 6 ص');
  });
});

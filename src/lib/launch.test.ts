import { describe, expect, it } from 'vitest';
import { shouldPlay, staggerDelay, T } from './launch';

describe('launch', () => {
  it('plays once per session', () => {
    expect(shouldPlay(false)).toBe(true);
    expect(shouldPlay(true)).toBe(false);
  });
  it('stagger is 70ms apart and capped', () => {
    expect(staggerDelay(1)).toBe(70);
    expect(staggerDelay(20)).toBe(560);
    expect(staggerDelay(-1)).toBe(0);
  });
  it('fits 1.7s', () => expect(T.total).toBeLessThanOrEqual(1700));
});

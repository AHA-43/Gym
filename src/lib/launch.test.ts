import { describe, expect, it } from 'vitest';
import { exitDelay, LAUNCH_MIN_MS } from './launch';

describe('exitDelay', () => {
  it('waits the remaining time', () => {
    expect(exitDelay(250)).toBe(LAUNCH_MIN_MS - 250);
  });
  it('never negative', () => {
    expect(exitDelay(5000)).toBe(0);
    expect(exitDelay(-5)).toBe(LAUNCH_MIN_MS);
  });
});

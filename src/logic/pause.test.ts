import { describe, expect, it } from 'vitest';
import { pausedDays, resumedStartDate } from './pause';

describe('vacation mode', () => {
  it('counts paused days, never negative', () => {
    expect(pausedDays('2026-12-01', '2026-12-08')).toBe(7);
    expect(pausedDays('2026-12-01', '2026-12-01')).toBe(0);
    expect(pausedDays('2026-12-05', '2026-12-01')).toBe(0);
  });
  it('shifts the start date so the week is unchanged', () => {
    expect(resumedStartDate('2026-11-29', '2026-12-10', '2026-12-17')).toBe('2026-12-06');
    expect(resumedStartDate('2026-11-29', '2026-12-10', '2026-12-10')).toBe('2026-11-29');
  });
});

import { describe, expect, it } from 'vitest';
import { TOTAL_SESSIONS, journeyProgress } from './journey';

describe('journeyProgress', () => {
  it('first session', () => {
    const j = journeyProgress({ done: 1, week: 1, doneThisWeek: 1 });
    expect(j.total).toBe(TOTAL_SESSIONS);
    expect(j.left).toBe(TOTAL_SESSIONS - 1);
    expect(j.weeksLeft).toBe(11);
    expect(j.leftThisWeek).toBe(3);
    expect(j.finished).toBe(false);
  });
  it('milestone lines move with progress', () => {
    const lines = [1, 8, 15, 30, 44].map((d) => journeyProgress({ done: d, week: 3, doneThisWeek: 1 }).line);
    expect(new Set(lines).size).toBe(5);
  });
  it('finished at the end, never negative', () => {
    const j = journeyProgress({ done: TOTAL_SESSIONS + 3, week: 14, doneThisWeek: 9 });
    expect(j.finished).toBe(true);
    expect(j.left).toBe(0);
    expect(j.weeksLeft).toBe(0);
    expect(j.leftThisWeek).toBe(0);
    expect(j.pct).toBe(100);
  });
});

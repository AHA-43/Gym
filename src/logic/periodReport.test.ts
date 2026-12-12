import { describe, expect, it } from 'vitest';
import { seed6Weeks } from '../data/seed6w';
import { adherence, monthlyReport } from './periodReport';

describe('adherence (flexible, no fixed weekdays)', () => {
  it('empty history → gentle restart line, zero streak', () => {
    const a = adherence([], '2026-12-14');
    expect(a.keptGoingWeeks).toBe(0);
    expect(a.activeStreak).toBe(0);
    expect(a.lineAr).toContain('نبدأ من جديد');
  });
  it('a missed week does not erase earlier weeks', () => {
    const dates = ['2026-11-02', '2026-11-04', '2026-11-06', '2026-11-09', '2026-11-11', '2026-11-13'];
    const a = adherence(dates, '2026-12-14', 8);
    expect(a.keptGoingWeeks).toBeGreaterThanOrEqual(2);
    expect(a.activeStreak).toBe(0);
  });
  it('4 sessions a week for 8 weeks → all good weeks', () => {
    const dates: string[] = [];
    for (let w = 0; w < 8; w++)
      for (let k = 0; k < 4; k++) dates.push(new Date(Date.UTC(2026, 9, 20 + w * 7 + k)).toISOString().slice(0, 10));
    const a = adherence(dates, '2026-12-14', 8);
    expect(a.goodWeeks).toBeGreaterThanOrEqual(6);
  });
});

describe('monthlyReport', () => {
  const { data, today } = seed6Weeks();
  it('summarises the last 30 days of the 6-week seed', () => {
    const r = monthlyReport(data, today);
    expect(r.sessions).toBeGreaterThanOrEqual(12);
    expect(r.volumeKg).toBeGreaterThan(0);
    expect(r.headlineAr.length).toBeGreaterThan(10);
  });
  it('no sessions → honest, kind headline', () => {
    const r = monthlyReport({ sessions: [], sets: [], habits: [] }, today);
    expect(r.sessions).toBe(0);
    expect(r.headlineAr).toContain('نبدأ من جديد');
  });
});

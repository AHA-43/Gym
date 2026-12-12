import { describe, expect, it } from 'vitest';
import { weeklyRecap } from './recap';

describe('weekly recap', () => {
  const base = { weekStart: '2026-11-29', doneSessions: [], workSets: [], habits: [] };
  it('empty week is framed kindly', () => {
    const r = weeklyRecap(base);
    expect(r).toMatchObject({ sessions: 0, volumeKg: 0, headline: 'أسبوع جديد = بداية جديدة' });
  });
  it('counts only this week and celebrates a full week', () => {
    const r = weeklyRecap({
      ...base,
      doneSessions: [
        { date: '2026-11-29', dayId: 'A', cardioMinutes: 10 },
        { date: '2026-12-01', dayId: 'B', cardioMinutes: 12 },
        { date: '2026-12-03', dayId: 'C', cardioMinutes: 10 },
        { date: '2026-12-05', dayId: 'D', cardioMinutes: 30 },
        { date: '2026-12-06', dayId: 'A', cardioMinutes: 10 }, // next week
      ],
      workSets: [
        { date: '2026-11-29', weight: 10, reps: 12, isPR: true },
        { date: '2026-12-06', weight: 50, reps: 10 },
      ],
      habits: [
        { date: '2026-11-30', perfect: true, waterOk: true, steps: 5000 },
        { date: '2026-12-01', perfect: false, waterOk: true, steps: 3000 },
      ],
    });
    expect(r).toMatchObject({
      sessions: 4,
      trainingDays: 4,
      volumeKg: 120,
      prs: 1,
      cardioMinutes: 62,
      perfectDays: 1,
      waterDays: 2,
      steps: 8000,
    });
    expect(r.headline).toBe('أسبوع كامل! أنتِ رهيبة');
  });
  it('PRs headline when not a full week', () => {
    const r = weeklyRecap({
      ...base,
      doneSessions: [{ date: '2026-11-29', dayId: 'A', cardioMinutes: 0 }],
      workSets: [{ date: '2026-11-29', weight: 10, reps: 10, isPR: true }],
    });
    expect(r.emoji).toBe('🏆');
  });
});

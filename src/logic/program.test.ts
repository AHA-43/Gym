import { describe, expect, it } from 'vitest';
import { DAYS } from '../data/days';
import { daysBetween, weekStartMonday, weekStartSunday } from './dates';
import {
  nextSession,
  phaseForWeek,
  planSession,
  prescribe,
  programStatus,
  programWeek,
  restSeconds,
  saturdayCardio,
  stepsGoal,
  warmupSets,
  weekLabelAr,
} from './program';

describe('dates', () => {
  it('daysBetween is DST-safe and signed', () => {
    expect(daysBetween('2026-03-01', '2026-04-01')).toBe(31);
    expect(daysBetween('2026-11-30', '2026-11-29')).toBe(-1);
  });
  it('weekStartMonday: Monday starts the week, Sunday ends it', () => {
    expect(weekStartMonday('2026-12-07')).toBe('2026-12-07'); // Monday
    expect(weekStartMonday('2026-12-09')).toBe('2026-12-07'); // Wednesday
    expect(weekStartMonday('2026-12-13')).toBe('2026-12-07'); // Sunday
    expect(weekStartMonday('2026-12-14')).toBe('2026-12-14'); // next Monday
  });
  it('weekStartSunday', () => {
    expect(weekStartSunday('2026-12-03')).toBe('2026-11-29');
  });
});

describe('program is a sequence, not a calendar', () => {
  it('the next session follows the number of finished sessions', () => {
    expect(nextSession(0)).toMatchObject({ dayId: 'A', ordinal: 1, ordinalAr: 'الأول', week: 1, number: 1 });
    expect(nextSession(1)).toMatchObject({ dayId: 'B', ordinal: 2, ordinalAr: 'الثاني', week: 1 });
    expect(nextSession(2)).toMatchObject({ dayId: 'C', ordinal: 3, ordinalAr: 'الثالث', week: 1 });
    expect(nextSession(3)).toMatchObject({ dayId: 'D', ordinal: 4, ordinalAr: 'الرابع', week: 1 });
    expect(nextSession(4)).toMatchObject({ dayId: 'A', ordinal: 1, week: 2, number: 5 });
  });
  it('week 1 for the first four sessions, week 2 from the fifth', () => {
    expect(programWeek(0)).toBe(1);
    expect(programWeek(3)).toBe(1);
    expect(programWeek(4)).toBe(2);
  });
  it('maps weeks to phases', () => {
    expect(phaseForWeek(1)?.nameAr).toBe('التأسيس');
    expect(phaseForWeek(4)?.nameAr).toBe('التأسيس');
    expect(phaseForWeek(5)?.nameAr).toBe('البناء');
    expect(phaseForWeek(9)?.nameAr).toBe('التقدّم');
    expect(phaseForWeek(12)?.nameAr).toBe('التقدّم');
    expect(phaseForWeek(13)).toBeNull();
  });
  it('week 13 is the light week, 14+ finished', () => {
    expect(programStatus(48).kind).toBe('light-week');
    expect(programStatus(52).kind).toBe('finished');
  });
  it('label', () => {
    expect(weekLabelAr(programStatus(8))).toBe('الأسبوع 3 من 12 — التأسيس');
  });
});

describe('prescribe', () => {
  const [hip, curl, , , tri] = DAYS.A.exercises;
  const abd = DAYS.C.exercises[2]!;

  it('weeks 1–2: 2 sets × 12–15, easy', () => {
    for (const w of [1, 2]) {
      expect(prescribe(hip!, 0, w)).toEqual({ sets: 2, reps: [12, 15], effort: '3-4', heavy: false });
      expect(prescribe(tri!, 4, w).reps).toEqual([12, 15]);
    }
  });
  it('weeks 1–2: abduction keeps 15–20', () => {
    expect(prescribe(abd, 2, 1).reps).toEqual([15, 20]);
  });
  it('weeks 3–4: 3 sets for first two, 2 for the rest', () => {
    expect(prescribe(hip!, 0, 3).sets).toBe(3);
    expect(prescribe(curl!, 1, 4).sets).toBe(3);
    expect(prescribe(tri!, 4, 3).sets).toBe(2);
    expect(prescribe(curl!, 1, 3).reps).toEqual([10, 15]);
  });
  it('weeks 5–8: full template', () => {
    expect(prescribe(tri!, 4, 5)).toEqual({ sets: 3, reps: [12, 15], effort: '1-2', heavy: false });
  });
  it('weeks 9–12: first exercise 8–10 heavier, others unchanged', () => {
    expect(prescribe(hip!, 0, 9)).toEqual({ sets: 3, reps: [8, 10], effort: '1-2', heavy: true });
    expect(prescribe(curl!, 1, 12).reps).toEqual([10, 15]);
    expect(prescribe(hip!, 0, 8).heavy).toBe(false);
  });
  it('weeks 9–12 heavy rule does not apply to Saturday arms/abs', () => {
    expect(prescribe(hip!, 0, 10, {}, false).heavy).toBe(false);
  });
  it('week 13: ~one third fewer sets', () => {
    expect(prescribe(hip!, 0, 13).sets).toBe(2);
    expect(prescribe(hip!, 0, 13).heavy).toBe(false);
  });
  it('light day removes one set but never below 1', () => {
    expect(prescribe(hip!, 0, 6, { light: true }).sets).toBe(2);
    expect(prescribe(tri!, 4, 1, { light: true }).sets).toBe(1);
    expect(prescribe(tri!, 4, 3, { light: true }).sets).toBe(1);
  });
  it('week 0 (before start) is treated like week 1', () => {
    expect(prescribe(hip!, 0, 0).sets).toBe(2);
  });
});

describe('planSession', () => {
  it('training day: 5 exercises then post cardio', () => {
    const p = planSession('A', 5);
    expect(p).toHaveLength(2);
    expect(p[0]!.type).toBe('lift');
    expect(p[0]!.type === 'lift' && p[0]!.slots.map((s) => s.exerciseId)).toEqual([
      'hip-thrust',
      'leg-curl',
      'lat-pulldown',
      'chest-press',
      'triceps-pushdown',
    ]);
    expect(p[1]).toEqual({ type: 'cardio', label: 'post' });
  });
  it('Saturday: cardio then abs (2 rounds); arms only from week 9 when chosen', () => {
    expect(planSession('D', 5, { saturdayArms: true }).map((b) => b.type)).toEqual(['cardio', 'lift']);
    const p = planSession('D', 9, { saturdayArms: true });
    expect(p.map((b) => (b.type === 'lift' ? b.label : b.type))).toEqual(['arms', 'cardio', 'abs']);
    const abs = p[2]!;
    expect(abs.type === 'lift' && abs.slots[0]!.prescription.sets).toBe(2);
    expect(planSession('D', 9).map((b) => b.type)).toEqual(['cardio', 'lift']);
  });
  it('light Saturday: abs 1 round', () => {
    const abs = planSession('D', 3, { light: true })[1]!;
    expect(abs.type === 'lift' && abs.slots[1]!.prescription.sets).toBe(1);
  });
});

describe('cardio, steps, rest, warm-up', () => {
  it('Saturday cardio per week', () => {
    expect(saturdayCardio(1).minutes).toBe(30);
    expect(saturdayCardio(4).intervalsAllowed).toBe(false);
    expect(saturdayCardio(5)).toMatchObject({ minutes: 40, intervalsAllowed: true });
    expect(saturdayCardio(9).minutes).toBe(45);
    expect(saturdayCardio(13).minutes).toBe(30);
  });
  it('steps goal +1000/week reaching 8000 at week 6', () => {
    expect(stepsGoal(1).goal).toBe(3000);
    expect(stepsGoal(6).goal).toBe(8000);
    expect(stepsGoal(8).goal).toBe(8000);
    expect(stepsGoal(9)).toEqual({ goal: 8000, stretch: 10000 });
    expect(stepsGoal(0).goal).toBe(3000);
    expect(stepsGoal(3, 5000).goal).toBe(7000);
  });
  it('rest defaults and overrides', () => {
    expect(restSeconds(true)).toBe(120);
    expect(restSeconds(false)).toBe(90);
    expect(restSeconds(true, { compound: 90, other: 60 })).toBe(90);
  });
  it('warm-up ½ × 10 and ¾ × 5, rounded down to 2.5', () => {
    expect(warmupSets(20)).toEqual([
      { weight: 10, reps: 10 },
      { weight: 15, reps: 5 },
    ]);
    expect(warmupSets(15)).toEqual([
      { weight: 7.5, reps: 10 },
      { weight: 10, reps: 5 },
    ]);
    expect(warmupSets(5)).toEqual([
      { weight: 2.5, reps: 10 },
      { weight: 2.5, reps: 5 },
    ]);
    expect(warmupSets(2.5)).toEqual([]);
  });
});

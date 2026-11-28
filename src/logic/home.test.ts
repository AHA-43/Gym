import { describe, expect, it } from 'vitest';
import { HOME_EXERCISES, HOME_WORKOUTS } from '../data/home';
import { homeHint, homeMinutes, homePrescription, homeTotals, prefillReps, suggestedHomeWorkout } from './home';

const ex = (id: string) => HOME_EXERCISES[id]!;

describe('home prescription', () => {
  it('starts gentle and grows with the phase', () => {
    expect(homePrescription(ex('glute-bridge'), 1)).toMatchObject({ sets: 2, target: [10, 12], unit: 'reps' });
    expect(homePrescription(ex('glute-bridge'), 5)).toMatchObject({ sets: 3, target: [12, 14] });
    expect(homePrescription(ex('glute-bridge'), 12)).toMatchObject({ sets: 3, target: [14, 16] });
  });
  it('holds grow by 10 seconds per phase', () => {
    expect(homePrescription(ex('knee-plank'), 1)).toMatchObject({ target: [20, 20], unit: 'secs' });
    expect(homePrescription(ex('knee-plank'), 9).target).toEqual([40, 40]);
  });
  it('a light day removes one set, never below 1', () => {
    expect(homePrescription(ex('chair-squat'), 6, true).sets).toBe(2);
    expect(homePrescription(ex('chair-squat'), 1, true).sets).toBe(1);
  });
  it('clamps weeks outside the program (week 0 and the light week 13)', () => {
    expect(homePrescription(ex('glute-bridge'), 0).sets).toBe(2);
    expect(homePrescription(ex('glute-bridge'), 13).sets).toBe(3);
  });
});

describe('home plan', () => {
  it('every workout only uses known exercises with 3 steps and a caution', () => {
    for (const w of HOME_WORKOUTS)
      for (const id of w.exerciseIds) {
        const e = HOME_EXERCISES[id];
        expect(e, id).toBeDefined();
        expect(e!.steps).toHaveLength(3);
        expect(e!.caution.length).toBeGreaterThan(10);
      }
  });
  it('matches the gym schedule', () => {
    expect(suggestedHomeWorkout('A').id).toBe('legs');
    expect(suggestedHomeWorkout('C').id).toBe('legs');
    expect(suggestedHomeWorkout('B').id).toBe('upper');
    expect(suggestedHomeWorkout('D').id).toBe('quick');
    expect(suggestedHomeWorkout(null).id).toBe('quick');
  });
  it('durations are sensible (10–40 min) and a light day is not longer', () => {
    for (const w of HOME_WORKOUTS) {
      const full = homeMinutes(w, 1);
      expect(full).toBeGreaterThanOrEqual(10);
      expect(full).toBeLessThanOrEqual(40);
      expect(homeMinutes(w, 1, true)).toBeLessThanOrEqual(full);
    }
  });
});

describe('progress hints', () => {
  it('first time, repeat, progress', () => {
    expect(homeHint(undefined, [10, 12])).toBe('first');
    expect(homeHint([12, 11], [10, 12])).toBe('repeat');
    expect(homeHint([12, 12], [10, 12])).toBe('progress');
  });
  it('prefill uses last best, capped by the top of the range', () => {
    expect(prefillReps(undefined, [10, 12])).toBe(10);
    expect(prefillReps([10, 11], [10, 12])).toBe(11);
    expect(prefillReps([15], [10, 12])).toBe(12);
  });
  it('totals separate reps from hold seconds', () => {
    const t = homeTotals([
      { exerciseId: 'glute-bridge', setIndex: 0, value: 10 },
      { exerciseId: 'glute-bridge', setIndex: 1, value: 12 },
      { exerciseId: 'knee-plank', setIndex: 0, value: 20 },
    ]);
    expect(t).toEqual({ sets: 3, reps: 22, holdSecs: 20 });
  });
});

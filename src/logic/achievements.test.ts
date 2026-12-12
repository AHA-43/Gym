import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, greeting, pick, totalVolume, unlockedIds, volumeComparison, type AchievementInput } from './achievements';

const base: AchievementInput = {
  doneSessions: [],
  workSets: [],
  machineSettingsCount: 0,
  measurementsCount: 0,
  perfectHabitDays: 0,
  programWeek: 1,
  mainExerciseIds: ['a', 'b'],
};
const sess = (week: number, dayId: string, extra: Partial<AchievementInput['doneSessions'][number]> = {}) => ({
  date: '2026-12-01',
  week,
  dayId,
  light: false,
  cardioMinutes: 0,
  ...extra,
});

describe('achievements', () => {
  it('nothing unlocked on a fresh install', () => {
    expect(unlockedIds(base)).toEqual([]);
  });
  it('first step, full week, light day and cardio target', () => {
    const i = {
      ...base,
      doneSessions: [
        sess(1, 'A'),
        sess(1, 'B', { light: true }),
        sess(1, 'C', { cardioMinutes: 15 }),
        sess(1, 'D', { cardioMinutes: 140 }),
      ],
    };
    const ids = unlockedIds(i);
    expect(ids).toEqual(expect.arrayContaining(['first-step', 'three', 'full-week', 'listen', 'cardio-150']));
    expect(ids).not.toContain('ten');
  });
  it('a full week needs all four days in the same program week', () => {
    const i = { ...base, doneSessions: [sess(1, 'A'), sess(1, 'B'), sess(2, 'C'), sess(2, 'D')] };
    expect(unlockedIds(i)).not.toContain('full-week');
  });
  it('PRs, explorer, honesty and tonnage', () => {
    const i = {
      ...base,
      workSets: [
        { exerciseId: 'a', weight: 100, reps: 3, isPR: true },
        { exerciseId: 'b', weight: 50, reps: 6, honestyExtra: 2 },
      ],
    };
    expect(unlockedIds(i)).toEqual(expect.arrayContaining(['first-pr', 'explorer', 'honest', 'tonnage']));
  });
  it('progress is capped at the target', () => {
    const a = ACHIEVEMENTS.find((x) => x.id === 'ten')!;
    expect(a.progress({ ...base, doneSessions: Array.from({ length: 14 }, () => sess(1, 'A')) })).toEqual([10, 10]);
  });
  it('phase 1 needs week 5 and some sessions', () => {
    expect(unlockedIds({ ...base, programWeek: 5 })).not.toContain('phase-1');
    expect(unlockedIds({ ...base, programWeek: 5, doneSessions: Array.from({ length: 6 }, () => sess(1, 'A')) })).toContain('phase-1');
  });
});

describe('fun & copy helpers', () => {
  it('volume and comparisons', () => {
    expect(totalVolume([{ exerciseId: 'x', weight: 12.5, reps: 10 }])).toBe(125);
    expect(volumeComparison(0)).toBeNull();
    expect(volumeComparison(650)).toContain('جمل');
    expect(volumeComparison(1200)).toContain('سيارة');
    expect(volumeComparison(1)).toBeNull();
  });
  it('greeting by time of day, with optional name', () => {
    expect(greeting(8, 'أسماء')).toBe('صباح الخير يا أسماء');
    expect(greeting(14)).toBe('هلا والله');
    expect(greeting(21)).toBe('مساء الخير');
    expect(greeting(2)).toBe('مساء الخير');
  });
  it('pick rotates deterministically', () => {
    expect(pick(['a', 'b', 'c'], 4)).toBe('b');
    expect(pick(['a', 'b'], -3)).toBe('b');
  });
});

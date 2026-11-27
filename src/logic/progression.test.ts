import { describe, expect, it } from 'vitest';
import { evaluateHonesty, honestyExerciseForWeek, isHonestySlot } from './honesty';
import { PLATEAU_NOTE, hitTop, isBigJump, stallInfo, suggestNext, type SessionPerf } from './progression';
import { bestByDate, isPersonalRecord, percentChange, strengthMessages } from './stats';

const R = [10, 12] as const;
const sess = (date: string, weight: number, reps: number[], extra: Partial<SessionPerf> = {}): SessionPerf => ({
  date,
  sets: reps.map((r) => ({ weight, reps: r })),
  repsRange: R,
  plannedSets: 3,
  ...extra,
});

describe('suggestNext — double progression', () => {
  it('first time: start weight from the PDF', () => {
    const s = suggestNext({ history: [], stepKg: 5, nextRange: R, startKg: 10 });
    expect(s).toMatchObject({ kind: 'first-time', weight: 10 });
  });
  it('first time without start weight → 0', () => {
    expect(suggestNext({ history: [], stepKg: 2.5, nextRange: R }).weight).toBe(0);
  });
  it('top of range on all sets → +2.5 on most machines', () => {
    const s = suggestNext({ history: [sess('2026-12-01', 15, [12, 12, 12])], stepKg: 2.5, nextRange: R });
    expect(s).toMatchObject({ kind: 'increase', weight: 17.5, targetReps: 10 });
  });
  it('+5 on leg press / hip thrust / abduction', () => {
    const s = suggestNext({ history: [sess('2026-12-01', 20, [12, 13, 12])], stepKg: 5, nextRange: R });
    expect(s).toMatchObject({ kind: 'increase', weight: 25 });
  });
  it('effort 1–2 or 3+ allows the increase; skipped effort does not block', () => {
    const h = sess('2026-12-01', 15, [12, 12, 12]);
    h.sets[2]!.effort = '1-2';
    h.sets[1]!.effort = '3+';
    expect(suggestNext({ history: [h], stepKg: 2.5, nextRange: R }).kind).toBe('increase');
  });
  it('effort "0" at the top → hold one more session', () => {
    const h = sess('2026-12-01', 15, [12, 12, 12]);
    h.sets[2]!.effort = '0';
    expect(suggestNext({ history: [h], stepKg: 2.5, nextRange: R })).toMatchObject({ kind: 'hold-effort', weight: 15 });
  });
  it('fewer sets than planned is not "top of range"', () => {
    const h = sess('2026-12-01', 15, [12, 12]);
    expect(hitTop(h)).toBe(false);
    expect(suggestNext({ history: [h], stepKg: 2.5, nextRange: R }).kind).toBe('hold');
  });
  it('not at top → hold, aim for one more rep (within range)', () => {
    const s = suggestNext({ history: [sess('2026-12-01', 15, [11, 10, 10])], stepKg: 2.5, nextRange: R });
    expect(s).toMatchObject({ kind: 'hold', weight: 15, targetReps: 11 });
    const low = suggestNext({ history: [sess('2026-12-01', 15, [7, 6, 6])], stepKg: 2.5, nextRange: R });
    expect(low.targetReps).toBe(10);
  });
  it('machine jump too big → add 2 reps first, then jump', () => {
    const a = suggestNext({
      history: [sess('2026-12-01', 15, [12, 12, 12])],
      stepKg: 2.5,
      nextRange: R,
      machineMinJumpKg: 5,
    });
    expect(a).toMatchObject({ kind: 'reps-first', weight: 15, targetReps: 14 });
    const b = suggestNext({
      history: [sess('2026-12-01', 15, [14, 14, 14])],
      stepKg: 2.5,
      nextRange: R,
      machineMinJumpKg: 5,
    });
    expect(b).toMatchObject({ kind: 'increase', weight: 20 });
  });
  it('machine jump equal to the step is fine', () => {
    const s = suggestNext({ history: [sess('2026-12-01', 20, [12, 12, 12])], stepKg: 5, nextRange: R, machineMinJumpKg: 5 });
    expect(s).toMatchObject({ kind: 'increase', weight: 25 });
  });
  it('below 8 reps after an increase → back to previous weight', () => {
    const s = suggestNext({
      history: [sess('2026-12-01', 15, [12, 12, 12]), sess('2026-12-03', 17.5, [8, 7, 6])],
      stepKg: 2.5,
      nextRange: R,
    });
    expect(s).toMatchObject({ kind: 'back', weight: 15 });
  });
  it('8+ reps after an increase → hold (not back)', () => {
    const s = suggestNext({
      history: [sess('2026-12-01', 15, [12, 12, 12]), sess('2026-12-03', 17.5, [9, 8, 8])],
      stepKg: 2.5,
      nextRange: R,
    });
    expect(s.kind).toBe('hold');
  });
  it('light day / pain session never triggers an increase', () => {
    const s = suggestNext({
      history: [sess('2026-12-01', 15, [10, 10, 10]), sess('2026-12-03', 12.5, [12, 12, 12], { excluded: true })],
      stepKg: 2.5,
      nextRange: R,
    });
    expect(s).toMatchObject({ kind: 'hold-light', weight: 15 });
  });
  it('only light sessions → keep the last weight', () => {
    const s = suggestNext({ history: [sess('2026-12-01', 10, [12, 12], { excluded: true })], stepKg: 2.5, nextRange: R });
    expect(s).toMatchObject({ kind: 'hold-light', weight: 10 });
  });
  it('sessions without sets are ignored', () => {
    const s = suggestNext({ history: [{ ...sess('2026-12-01', 0, []) }], stepKg: 2.5, nextRange: R, startKg: 5 });
    expect(s.kind).toBe('first-time');
  });
  it('no progress for 2 sessions → gentle sleep/food note', () => {
    const s = suggestNext({
      history: [sess('2026-12-01', 15, [11, 10, 10]), sess('2026-12-03', 15, [11, 10, 10]), sess('2026-12-06', 15, [10, 10, 10])],
      stepKg: 2.5,
      nextRange: R,
    });
    expect(s.kind).toBe('hold');
    expect(s.plateauNote).toBe(PLATEAU_NOTE);
  });
  it('one stalled session → no note yet', () => {
    const s = suggestNext({
      history: [sess('2026-12-01', 15, [11, 10, 10]), sess('2026-12-03', 15, [11, 10, 10])],
      stepKg: 2.5,
      nextRange: R,
    });
    expect(s.plateauNote).toBeUndefined();
  });
  it('3 weeks without progress → −10%', () => {
    const h = [
      sess('2026-12-01', 20, [11, 10, 10]),
      sess('2026-12-08', 20, [11, 10, 10]),
      sess('2026-12-15', 20, [10, 10, 10]),
      sess('2026-12-22', 20, [11, 10, 10]),
    ];
    const s = suggestNext({ history: h, stepKg: 2.5, nextRange: R });
    expect(s).toMatchObject({ kind: 'deload', weight: 18 });
  });
  it('3 stalled sessions within less than 3 weeks → no deload yet', () => {
    const h = [
      sess('2026-12-01', 20, [11, 10, 10]),
      sess('2026-12-03', 20, [11, 10, 10]),
      sess('2026-12-06', 20, [10, 10, 10]),
      sess('2026-12-08', 20, [11, 10, 10]),
    ];
    expect(suggestNext({ history: h, stepKg: 2.5, nextRange: R }).kind).toBe('hold');
  });
  it('excluded sessions do not count as stalls', () => {
    const h = [
      sess('2026-12-01', 20, [11, 10, 10]),
      sess('2026-12-08', 20, [8, 8], { excluded: true }),
      sess('2026-12-15', 20, [8, 8], { excluded: true }),
      sess('2026-12-22', 20, [11, 11, 10]),
    ];
    const info = stallInfo(h.filter((x) => !x.excluded));
    expect(info.stallCount).toBe(0);
  });
  it('honesty test with > 4 extra reps → heavier', () => {
    const s = suggestNext({
      history: [sess('2026-12-01', 10, [12, 11, 18], { honestyExtra: 6 })],
      stepKg: 2.5,
      nextRange: R,
    });
    expect(s).toMatchObject({ kind: 'honesty-up', weight: 12.5 });
  });
  it('honesty test with exactly 4 extra → normal rules', () => {
    const s = suggestNext({
      history: [sess('2026-12-01', 10, [12, 11, 16], { honestyExtra: 4 })],
      stepKg: 2.5,
      nextRange: R,
    });
    expect(s.kind).toBe('hold');
  });
  it('uses the top weight when sets used different weights', () => {
    const h: SessionPerf = {
      date: '2026-12-01',
      sets: [
        { weight: 15, reps: 12 },
        { weight: 17.5, reps: 12 },
        { weight: 17.5, reps: 12 },
      ],
      repsRange: R,
      plannedSets: 3,
    };
    expect(suggestNext({ history: [h], stepKg: 2.5, nextRange: R }).weight).toBe(20);
  });
});

describe('sanity checks', () => {
  it('flags jumps over 50%', () => {
    expect(isBigJump(16, 10)).toBe(true);
    expect(isBigJump(15, 10)).toBe(false);
    expect(isBigJump(50, undefined)).toBe(false);
    expect(isBigJump(5, 0)).toBe(false);
  });
});

describe('honesty test', () => {
  it('runs in weeks 4/6/8/10/12, rotating safe machines', () => {
    expect(honestyExerciseForWeek(2)).toBeNull();
    expect(honestyExerciseForWeek(4)).toBe('chest-press');
    expect(honestyExerciseForWeek(6)).toBe('lat-pulldown');
    expect(honestyExerciseForWeek(8)).toBe('leg-curl');
    expect(honestyExerciseForWeek(10)).toBe('chest-press');
    expect(honestyExerciseForWeek(12)).toBe('lat-pulldown');
    expect(honestyExerciseForWeek(13)).toBeNull();
  });
  it('never on light days, alternatives or twice a week', () => {
    const base = { week: 4, exerciseId: 'chest-press', light: false, isAlternative: false, doneThisWeek: false };
    expect(isHonestySlot(base)).toBe(true);
    expect(isHonestySlot({ ...base, light: true })).toBe(false);
    expect(isHonestySlot({ ...base, isAlternative: true })).toBe(false);
    expect(isHonestySlot({ ...base, doneThisWeek: true })).toBe(false);
    expect(isHonestySlot({ ...base, exerciseId: 'leg-press' })).toBe(false);
  });
  it('evaluates extra reps', () => {
    expect(evaluateHonesty(17, 12, 10, 2.5)).toMatchObject({ extra: 5, heavier: true, suggestedKg: 12.5 });
    expect(evaluateHonesty(16, 12, 10, 2.5)).toMatchObject({ extra: 4, heavier: false, suggestedKg: 10 });
    expect(evaluateHonesty(9, 12, 10, 2.5).extra).toBe(0);
  });
});

describe('stats', () => {
  const prev = [
    { exerciseId: 'x', weight: 10, reps: 12, date: '2026-12-01' },
    { exerciseId: 'x', weight: 12.5, reps: 10, date: '2026-12-03' },
  ];
  it('PR: heavier or more reps at top weight; never on first set ever', () => {
    expect(isPersonalRecord([], { weight: 50, reps: 10 })).toBe(false);
    expect(isPersonalRecord(prev, { weight: 15, reps: 8 })).toBe(true);
    expect(isPersonalRecord(prev, { weight: 12.5, reps: 11 })).toBe(true);
    expect(isPersonalRecord(prev, { weight: 12.5, reps: 10 })).toBe(false);
    expect(isPersonalRecord(prev, { weight: 10, reps: 15 })).toBe(false);
    expect(isPersonalRecord(prev, { weight: 20, reps: 0 })).toBe(false);
  });
  it('bestByDate and percentChange', () => {
    expect(bestByDate(prev).map((x) => x.weight)).toEqual([10, 12.5]);
    expect(percentChange(20, 25)).toBe(25);
    expect(percentChange(0, 25)).toBe(0);
  });
  it('strength messages per group', () => {
    const sets = [
      { exerciseId: 'lat-pulldown', weight: 15, reps: 10, date: '2026-12-01' },
      { exerciseId: 'lat-pulldown', weight: 20, reps: 10, date: '2026-12-29' },
      { exerciseId: 'hip-thrust', weight: 20, reps: 10, date: '2026-12-01' },
      { exerciseId: 'hip-thrust', weight: 20, reps: 12, date: '2026-12-29' },
    ];
    const m = strengthMessages(sets);
    expect(m).toHaveLength(1);
    expect(m[0]!.textAr).toBe('قوتك في السحب زادت 33%');
  });
});

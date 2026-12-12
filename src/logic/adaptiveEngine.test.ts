import { describe, expect, it } from 'vitest';
import {
  autoProgression,
  calorieAdvice,
  deloadAdvice,
  deloadSets,
  muscleVolume,
  plateau,
  recoveryGuard,
  visibleRecs,
  volumeRadar,
  weeklyTrend,
  type ExerciseInput,
} from './adaptiveEngine';
import type { SessionPerf, SetPerf } from './progression';

const sets = (n: number, weight: number, reps: number, effort?: SetPerf['effort']): SetPerf[] =>
  Array.from({ length: n }, () => ({ weight, reps, effort }));
const sess = (date: string, ss: SetPerf[], o: Partial<SessionPerf> = {}): SessionPerf => ({
  date,
  sets: ss,
  repsRange: [10, 12],
  plannedSets: 3,
  ...o,
});
const ex = (history: SessionPerf[], o: Partial<ExerciseInput> = {}): ExerciseInput => ({
  exerciseId: 'hip-thrust',
  nameAr: 'جهاز الهيب ثرست',
  history,
  stepKg: 2.5,
  nextRange: [10, 12],
  hasAlternative: true,
  ...o,
});

describe('1. auto progression', () => {
  it('top of range on every set at RIR ≥ 2 → +2.5 kg and reps back to the bottom of the range', () => {
    const r = autoProgression(ex([sess('2026-12-01', sets(3, 40, 12, '3+'))]));
    expect(r).toMatchObject({ kind: 'progress', title: 'ترقية ذكية جاهزة: +2.5 كجم', action: { type: 'weight', weight: 42.5, reps: 10 } });
  });
  it("uses the machine's smallest jump when it is bigger", () => {
    const r = autoProgression(ex([sess('2026-12-01', sets(3, 40, 12, '3+'))], { machineMinJumpKg: 5 }));
    expect(r?.action).toMatchObject({ weight: 45 });
  });
  it('not ready: a set below the top, hard effort, unknown effort, light day or pain', () => {
    expect(autoProgression(ex([sess('2026-12-01', [...sets(2, 40, 12, '3+'), ...sets(1, 40, 11, '3+')])]))).toBeNull();
    expect(autoProgression(ex([sess('2026-12-01', [...sets(2, 40, 12, '3+'), ...sets(1, 40, 12, '1-2')])]))).toBeNull();
    expect(autoProgression(ex([sess('2026-12-01', sets(3, 40, 12))]))).toBeNull();
    expect(autoProgression(ex([sess('2026-12-01', sets(3, 40, 12, '3+'), { excluded: true })]))).toBeNull();
  });
  it('a light/pain session after the good one cancels the badge', () => {
    expect(
      autoProgression(ex([sess('2026-12-01', sets(3, 40, 12, '3+')), sess('2026-12-04', sets(3, 40, 12, '3+'), { excluded: true })])),
    ).toBeNull();
  });
});

describe('2. plateau detector', () => {
  const same = (effort: SetPerf['effort'], n = 2) =>
    Array.from({ length: n }, (_, i) => sess(`2026-12-0${i + 1}`, sets(3, 40, 10, effort)));
  it('case A: same weight/reps for two sessions and RIR ≥ 2 → raise the weight now', () => {
    const r = plateau(ex(same('3+')));
    expect(r).toMatchObject({ kind: 'plateau', action: { type: 'weight', weight: 42.5, reps: 10 } });
    expect(r?.body).toContain('مريحًا');
  });
  it('case A also after three sessions', () => {
    expect(plateau(ex(same('3+', 3)))?.body).toContain('3 حصص');
  });
  it('case B: max effort and the muscle is under MAV → add one work set', () => {
    expect(plateau(ex(same('0'), { muscleWeeklySets: 9 }))?.action).toEqual({ type: 'extra-set', exerciseId: 'hip-thrust' });
  });
  it('case B: volume is fine → swap for an equivalent; no alternative → temporary relief', () => {
    expect(plateau(ex(same('0'), { muscleWeeklySets: 16 }))?.action).toEqual({ type: 'swap', exerciseId: 'hip-thrust' });
    expect(plateau(ex(same('0'), { muscleWeeklySets: 16, hasAlternative: false }))?.action).toMatchObject({ type: 'weight', weight: 36 });
  });
  it('no plateau when she improved, only one session, or effort was never recorded', () => {
    expect(plateau(ex([sess('2026-12-01', sets(3, 40, 10, '3+')), sess('2026-12-04', sets(3, 40, 11, '3+'))]))).toBeNull();
    expect(plateau(ex([sess('2026-12-01', sets(3, 40, 10, '3+'))]))).toBeNull();
    expect(plateau(ex(same(undefined)))).toBeNull();
  });
  it('light or pain sessions do not count as a stall', () => {
    expect(
      plateau(ex([sess('2026-12-01', sets(3, 40, 10, '3+')), sess('2026-12-04', sets(3, 40, 8, '3+'), { excluded: true })])),
    ).toBeNull();
  });
});

describe('3. adaptive calories', () => {
  const week = (start: string, kgs: number[]) =>
    kgs.map((kg, i) => ({ date: new Date(Date.parse(start) + i * 86_400_000).toISOString().slice(0, 10), kg }));
  const today = '2026-12-14';
  const flat = [...week('2026-11-30', [60, 60.1, 59.9, 60]), ...week('2026-12-07', [60, 60.1, 59.9, 60])];
  it('needs ≥ 4 readings, readings in both weeks, and ≥ 70% calorie logging', () => {
    expect(weeklyTrend(flat.slice(0, 3), today)).toBeNull();
    expect(calorieAdvice({ goal: 'cut', today, weights: flat, kcalLoggedDays: 9 })).toBeNull(); // 64%
    expect(calorieAdvice({ goal: 'cut', today, weights: flat, kcalLoggedDays: 10 })).not.toBeNull();
  });
  it('cut + stalled weight → −150 kcal', () => {
    expect(calorieAdvice({ goal: 'cut', today, weights: flat, kcalLoggedDays: 12 })?.action).toEqual({ type: 'kcal', delta: -150 });
  });
  it('cut + dropping too fast (< −1%/week) → protect muscle (+150)', () => {
    const fast = [...week('2026-11-30', [61, 61, 61, 61]), ...week('2026-12-07', [60, 60, 60, 60])];
    expect(calorieAdvice({ goal: 'cut', today, weights: fast, kcalLoggedDays: 14 })?.action).toEqual({ type: 'kcal', delta: 150 });
  });
  it('cut + healthy drop (−0.5%) → no advice', () => {
    const ok = [...week('2026-11-30', [60.3, 60.3, 60.3, 60.3]), ...week('2026-12-07', [60, 60, 60, 60])];
    expect(calorieAdvice({ goal: 'cut', today, weights: ok, kcalLoggedDays: 14 })).toBeNull();
  });
  it('bulk: stalled → +150…200, too fast (> +0.5%) → −150', () => {
    expect(calorieAdvice({ goal: 'bulk', today, weights: flat, kcalLoggedDays: 14 })?.action).toMatchObject({ type: 'kcal', delta: 175 });
    const fast = [...week('2026-11-30', [60, 60, 60, 60]), ...week('2026-12-07', [60.5, 60.5, 60.5, 60.5])];
    expect(calorieAdvice({ goal: 'bulk', today, weights: fast, kcalLoggedDays: 14 })?.action).toEqual({ type: 'kcal', delta: -150 });
  });
  it('maintenance: drift beyond ±0.5% is flagged, small drift is not', () => {
    const up = [...week('2026-11-30', [60, 60, 60, 60]), ...week('2026-12-07', [60.5, 60.5, 60.5, 60.5])];
    expect(calorieAdvice({ goal: 'maintain', today, weights: up, kcalLoggedDays: 14 })?.action).toEqual({ type: 'kcal', delta: -150 });
    expect(calorieAdvice({ goal: 'maintain', today, weights: flat, kcalLoggedDays: 14 })).toBeNull();
  });
});

describe('4. smart deload', () => {
  const base = { week: 4, volumes: [], strainDays7: 0 };
  it('three exercises lost volume since last time', () => {
    const v = [1, 2, 3].map((n) => ({ exerciseId: `e${n}`, prev: 1000, last: 900 }));
    expect(deloadAdvice({ ...base, volumes: v })).toMatchObject({ kind: 'deload', action: { type: 'deload', week: 4 } });
    expect(deloadAdvice({ ...base, volumes: v.slice(0, 2) })).toBeNull();
  });
  it('pain or low readiness twice in 7 days; 6+ weeks without a deload', () => {
    expect(deloadAdvice({ ...base, strainDays7: 2 })).not.toBeNull();
    expect(deloadAdvice({ ...base, strainDays7: 1 })).toBeNull();
    expect(deloadAdvice({ ...base, week: 6 })).not.toBeNull();
    expect(deloadAdvice({ ...base, week: 8, lastDeloadWeek: 4 })).toBeNull();
  });
  it("not offered again while active, nor in the program's own light week", () => {
    expect(deloadAdvice({ ...base, strainDays7: 3, activeDeloadWeek: 4 })).toBeNull();
    expect(deloadAdvice({ ...base, week: 13, strainDays7: 3 })).toBeNull();
  });
  it('cuts about 40% of the sets, never below one', () => {
    expect([3, 2, 1].map(deloadSets)).toEqual([2, 1, 1]);
    expect(deloadSets(5)).toBe(3);
  });
});

describe('5. recovery guard', () => {
  const now = Date.parse('2026-12-10T12:00:00Z');
  const base = { nowMs: now, today: '2026-12-10', sessions: [], hiitCardio7: 0, legSets7: 0, cardioNext: true };
  it('heavy legs in the last 24 h → easy Zone 2 today', () => {
    const r = recoveryGuard({ ...base, sessions: [{ finishedAt: now - 10 * 3_600_000, date: '2026-12-10', legSets: 9 }] });
    expect(r).toMatchObject({ kind: 'recovery', action: { type: 'zone2' } });
  });
  it('legs two days ago, or only a light leg day, stay quiet', () => {
    expect(recoveryGuard({ ...base, sessions: [{ finishedAt: now - 40 * 3_600_000, date: '2026-12-08', legSets: 9 }] })).toBeNull();
    expect(recoveryGuard({ ...base, sessions: [{ finishedAt: now - 5 * 3_600_000, date: '2026-12-10', legSets: 3 }] })).toBeNull();
  });
  it('high leg volume plus several interval sessions also triggers', () => {
    expect(recoveryGuard({ ...base, legSets7: 20, hiitCardio7: 2 })).not.toBeNull();
    expect(recoveryGuard({ ...base, legSets7: 20, hiitCardio7: 1 })).toBeNull();
  });
  it('only matters when today is a cardio day', () => {
    expect(
      recoveryGuard({ ...base, cardioNext: false, sessions: [{ finishedAt: now - 3_600_000, date: '2026-12-10', legSets: 12 }] }),
    ).toBeNull();
  });
});

describe('6. volume & mobility radar', () => {
  it('counts primary 1.0 and helpers 0.5', () => {
    const v = muscleVolume([{ exerciseId: 'chest-press' }, { exerciseId: 'chest-press' }, { exerciseId: 'triceps-pushdown' }]);
    expect(v.chest).toBe(2);
    expect(v.triceps).toBe(2 * 0.5 + 1);
    expect(v.shoulders).toBe(1);
  });
  const enough = { glutes: 12, quads: 8, hamstrings: 9, back: 12, chest: 9, shoulders: 6, biceps: 5, triceps: 6, abs: 6, abductors: 6 };
  it('flags a muscle under its minimum two weeks in a row, not one week', () => {
    const r = volumeRadar({
      today: '2026-12-10',
      weeks: [
        { ...enough, quads: 4 },
        { ...enough, quads: 5 },
      ],
      lastStretchDate: '2026-12-09',
      hasSessions: true,
    });
    expect(r.find((x) => x.kind === 'volume')?.title).toContain('مقدمة الفخذ');
    expect(
      volumeRadar({ today: '2026-12-10', weeks: [{ ...enough, quads: 4 }, enough], lastStretchDate: '2026-12-09', hasSessions: true }),
    ).toHaveLength(0);
  });
  it('mobility: 7+ days without stretching', () => {
    expect(volumeRadar({ today: '2026-12-10', weeks: null, lastStretchDate: '2026-12-02', hasSessions: true }).map((r) => r.kind)).toEqual([
      'mobility',
    ]);
    expect(volumeRadar({ today: '2026-12-10', weeks: null, lastStretchDate: '2026-12-04', hasSessions: true })).toHaveLength(0);
    expect(volumeRadar({ today: '2026-12-10', weeks: null, hasSessions: false })).toHaveLength(0);
  });
});

describe('ranking', () => {
  it('orders by priority and hides snoozed ones until their date', () => {
    const mk = (id: string, priority: number) => ({
      id,
      priority,
      kind: 'progress' as const,
      title: id,
      body: '',
      actionLabel: '',
      action: { type: 'zone2' as const },
    });
    const recs = [mk('a', 10), mk('b', 90), mk('c', 50)];
    expect(visibleRecs(recs, {}, '2026-12-10').map((r) => r.id)).toEqual(['b', 'c', 'a']);
    expect(visibleRecs(recs, { b: { until: '2026-12-13' } }, '2026-12-10').map((r) => r.id)).toEqual(['c', 'a']);
    expect(visibleRecs(recs, { b: { until: '2026-12-13' } }, '2026-12-13').map((r) => r.id)).toEqual(['b', 'c', 'a']);
  });
});

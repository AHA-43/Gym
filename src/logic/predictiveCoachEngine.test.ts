import { describe, expect, it } from 'vitest';
import { seed6Weeks } from '../data/seed6w';
import {
  bodyModel,
  crossDomain,
  e1rm,
  exerciseRecords,
  forecastRecs,
  livePivot,
  predictiveAnalysis,
  projectWeight,
  sfrFingerprint,
  sfrRecs,
  stallForecast,
  strengthModel,
  weeksToStrength,
  weeksToWeight,
} from './predictiveCoachEngine';

const seed = seed6Weeks();
const { data, today, week } = seed;

describe('e1RM', () => {
  it('adds reps in reserve to the reps (Epley)', () => {
    expect(e1rm(60, 10, 0)).toBeCloseTo(80);
    expect(e1rm(60, 10, 3)).toBeCloseTo(86);
  });
});

describe('SFR fingerprint', () => {
  const sfr = sfrFingerprint(data);
  const by = (id: string) => sfr.find((e) => e.exerciseId === id)!;
  it('flags the star exercise as high and the flat, always-maximal one as low', () => {
    expect(by('hip-thrust').verdict).toBe('high');
    expect(by('leg-press').verdict).toBe('low');
  });
  it('ranks the star above the weak one', () => {
    expect(by('hip-thrust').sfr).toBeGreaterThan(by('leg-press').sfr);
  });
  it('needs at least 3 sessions across 2 weeks', () => {
    const one = sfrFingerprint({ sessions: data.sessions.slice(0, 2), sets: data.sets });
    expect(one.every((e) => e.verdict === 'insufficient')).toBe(true);
  });
  it('recommends swapping the weak exercise for its alternative with the numbers', () => {
    const r = sfrRecs(sfr)[0]!;
    expect(r.id).toBe('sfr:leg-press');
    expect(r.body).toMatch(/\d/);
  });
  it('keeps an alternative machine separate from the main one', () => {
    const recs = exerciseRecords({
      sessions: data.sessions,
      sets: data.sets.map((s) => (s.exerciseId === 'leg-press' ? { ...s, exerciseId: 'high-foot-leg-press' } : s)),
    });
    expect(recs.has('leg-press')).toBe(false);
    expect(recs.has('high-foot-leg-press')).toBe(true);
  });
});

describe('cross-domain patterns', () => {
  const found = crossDomain(data);
  it('discovers the planted low-carb effect, with a number and a threshold', () => {
    const f = found.find((x) => x.factor === 'carbs')!;
    expect(f).toBeDefined();
    expect(f.worseWhen).toBe('low');
    expect(f.effectPct).toBeGreaterThanOrEqual(5);
    expect(f.threshold).toBeGreaterThan(120);
    expect(f.textAr).toMatch(/ينخفض \d+%/);
    expect(f.textAr).toMatch(/الكارب/);
  });
  it('finds nothing when food is unrelated to performance', () => {
    const flat = { ...data, habits: data.habits.map((h) => ({ ...h, carbsG: 180, kcal: 1700, proteinG: 100, steps: 6000, sleep: true })) };
    expect(crossDomain(flat)).toHaveLength(0);
  });
  it('needs enough sessions', () => {
    expect(crossDomain({ ...data, sessions: data.sessions.slice(0, 5), sets: [] })).toHaveLength(0);
  });
});

describe('stall & fatigue forecast', () => {
  const f = stallForecast(exerciseRecords(data));
  it('warns about the chest press before it plateaus', () => {
    const c = f.find((x) => x.exerciseId === 'chest-press')!;
    expect(c).toBeDefined();
    expect(c.rirAfter).toBeLessThan(c.rirBefore);
    expect(c.severity).toBe('fatigue');
  });
  it('does not warn about the star exercise', () => {
    expect(f.find((x) => x.exerciseId === 'hip-thrust')).toBeUndefined();
  });
  it('turns one flagged exercise into a trim-a-set decision, three into a deload', () => {
    expect(forecastRecs(f.slice(0, 1), { week })[0]!.action.type).toBe('trim-set');
    const many = [f[0]!, { ...f[0]!, exerciseId: 'a' }, { ...f[0]!, exerciseId: 'b' }];
    expect(forecastRecs(many, { week })[0]!.action.type).toBe('deload');
    expect(forecastRecs(many, { week, activeDeloadWeek: week })[0]!.action.type).toBe('trim-set');
  });
});

describe('live in-session pivot', () => {
  const base = { exerciseId: 'leg-press', weight: 80, reps: 8, effort: '0' as const, rangeMin: 10, remainingSets: 2, stepKg: 5 };
  it('recalibrates when the first set is ≥2 reps short at high effort', () => {
    const p = livePivot(base)!;
    expect(p.newWeight).toBe(75);
    expect(p.shortBy).toBe(2);
    expect(p.trimSet).toBe(false);
  });
  it('also drops a set when 3+ remain and she hit failure', () => {
    expect(livePivot({ ...base, remainingSets: 3 })!.trimSet).toBe(true);
  });
  it('leaves her alone when effort was easy, or the miss is small, or nothing remains', () => {
    expect(livePivot({ ...base, effort: '3+' })).toBeNull();
    expect(livePivot({ ...base, reps: 9 })).toBeNull();
    expect(livePivot({ ...base, remainingSets: 0 })).toBeNull();
  });
  it('compares with her last first set at the same weight when she has one', () => {
    expect(livePivot({ ...base, previousFirstReps: 12, reps: 10 })!.shortBy).toBe(2);
    expect(livePivot({ ...base, previousFirstReps: 9, reps: 8 })).toBeNull();
  });
  it('always lowers the weight by at least one step', () => {
    expect(livePivot({ ...base, weight: 10, stepKg: 2.5 })!.newWeight).toBeLessThan(10);
  });
});

describe('body model & what-if simulator', () => {
  const m = bodyModel(data.habits, addDaysStr(today, -1))!;
  function addDaysStr(d: string, n: number) {
    const x = new Date(`${d}T12:00:00`);
    x.setDate(x.getDate() + n);
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  }
  it('sees the plateau: weight flat for the last 3 weeks, so maintenance ≈ intake', () => {
    expect(m).not.toBeNull();
    expect(Math.abs(m.slopeKgWeek)).toBeLessThan(0.25);
    expect(Math.abs(m.tdee - m.avgKcal)).toBeLessThan(300);
  });
  it('needs enough weigh-ins and calorie days', () => {
    expect(bodyModel(data.habits.slice(-5), today)).toBeNull();
  });
  it('−200 kcal gives a lower weight than +200 after 8 weeks', () => {
    const down = projectWeight(m, -200, 8).at(-1)!.kg;
    const up = projectWeight(m, 200, 8).at(-1)!.kg;
    // 400 kcal/day apart × 56 days ÷ 7700 ≈ 2.9 kg (a little less with metabolic adaptation)
    expect(up - down).toBeGreaterThan(2.4);
    expect(up - down).toBeLessThan(3.1);
    expect(down).toBeLessThan(m.maKg - 1);
    expect(projectWeight(m, 0, 0)[0]!.kg).toBeCloseTo(m.maKg, 5);
  });
  it('times a goal weight, or says never when the direction is wrong', () => {
    expect(weeksToWeight(m, m.maKg - 2, -300)).toBeGreaterThan(0);
    expect(weeksToWeight(m, m.maKg - 2, +300)).toBeNull();
  });
  it('projects a strength target from her own pace', () => {
    const s = strengthModel(exerciseRecords(data), 'hip-thrust')!;
    expect(s.gainKgWeek).toBeGreaterThan(0);
    expect(weeksToStrength(s, s.currentKg + s.gainKgWeek * 4)).toBe(4);
    const flat = strengthModel(exerciseRecords(data), 'leg-press')!;
    expect(weeksToStrength(flat, flat.currentKg + 20)).toBeNull();
  });
});

describe('predictiveAnalysis', () => {
  it('produces ranked, number-backed recommendations from 6 weeks of data', () => {
    const out = predictiveAnalysis(data, { week });
    const ids = out.recs.map((r) => r.id);
    expect(ids).toContain('forecast:chest-press');
    expect(ids.some((i) => i.startsWith('pattern:'))).toBe(true);
    expect(ids).toContain('sfr:leg-press');
    expect(out.recs.every((r) => r.body.length > 10)).toBe(true);
  });
});

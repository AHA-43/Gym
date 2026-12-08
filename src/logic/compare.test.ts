import { describe, expect, it } from 'vitest';
import { LADDER, pickComparison } from './compare';

describe('pickComparison', () => {
  it('null below the first rung', () => {
    expect(pickComparison(0, [], 0)).toBeNull();
    expect(pickComparison(2, [], 0)).toBeNull();
  });
  it('ladder is strictly increasing with unique ids', () => {
    for (let i = 1; i < LADDER.length; i++) expect(LADDER[i]!.kg).toBeGreaterThan(LADDER[i - 1]!.kg);
    expect(new Set(LADDER.map((r) => r.id)).size).toBe(LADDER.length);
  });
  it('picks a rung close to (and not above) the lifted weight', () => {
    for (const kg of [30, 120, 650, 1608, 2300, 5000, 90000]) {
      const p = pickComparison(kg, [], 0)!;
      const r = LADDER.find((x) => x.id === p.id)!;
      expect(r.kg).toBeLessThanOrEqual(kg);
      if (kg <= 12000 * 2.5) expect(r.kg).toBeGreaterThanOrEqual(kg * 0.4);
    }
  });
  it('says تقريبًا when close and أكثر من when well above', () => {
    expect(pickComparison(610, [], 0)!.text).toContain('تقريبًا');
    expect(pickComparison(1100, ['car-small'], 0)!.text).toContain('أكثر من');
    expect(pickComparison(1100, ['car-small', 'cow', 'camel'], 0)!.text).toContain('حوالي ضعف');
  });
  it('does not repeat recent picks while other close rungs exist', () => {
    const seen: string[] = [];
    for (let i = 0; i < 3; i++) {
      const p = pickComparison(1608, seen, i)!;
      expect(seen).not.toContain(p.id);
      seen.unshift(p.id);
    }
  });
  it('when every close rung was used, reuses the one shown longest ago', () => {
    const p = pickComparison(1608, ['hippo', 'car-small', 'cow'], 0)!;
    expect(p.id).toBe('cow');
  });
  it('the same inputs always give the same pick', () => {
    expect(pickComparison(900, ['cow'], 7)).toEqual(pickComparison(900, ['cow'], 7));
  });
});

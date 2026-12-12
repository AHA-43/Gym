import { describe, expect, it } from 'vitest';
import { FOODS } from './foods';

describe('food table', () => {
  it('has sane macros (kcal ≈ 4p + 4c + 9f within 25%)', () => {
    for (const f of FOODS) {
      if (f.kcal < 30) continue;
      const est = 4 * f.p + 4 * f.c + 9 * f.f;
      expect(Math.abs(est - f.kcal) / f.kcal, f.name).toBeLessThan(0.25);
    }
  });
  it('every food has keywords, a unit and a positive serving', () => {
    for (const f of FOODS) {
      expect(f.k.length, f.name).toBeGreaterThan(0);
      expect(f.unit, f.name).toBeTruthy();
      expect(f.g, f.name).toBeGreaterThan(0);
    }
  });
  it('no keyword is claimed by two different foods', () => {
    const seen = new Map<string, string>();
    for (const f of FOODS)
      for (const k of f.k) {
        const o = seen.get(k);
        expect(o === undefined || o === f.name, `${k}: ${o} vs ${f.name}`).toBe(true);
        seen.set(k, f.name);
      }
  });
});

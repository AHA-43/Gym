import { describe, expect, it } from 'vitest';
import { benjaminiHochberg, permutationP, seededRng } from './stats';

describe('stats rigor', () => {
  it('seeded rng is reproducible', () => {
    const a = seededRng(5);
    const b = seededRng(5);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
  it('permutation p is small for a real gap and large for noise', () => {
    const real = [1, 1.1, 0.9, 1, 1.05, 5, 5.1, 4.9, 5, 4.95];
    const stat = (s: readonly number[]) => Math.abs(s.slice(0, 5).reduce((a, b) => a + b, 0) - s.slice(5).reduce((a, b) => a + b, 0));
    expect(permutationP(real, stat, stat(real), 400)).toBeLessThan(0.05);
    const noise = [3, 1, 4, 1.5, 2, 3.2, 1.1, 4.1, 1.6, 2.1];
    expect(permutationP(noise, stat, 0, 200)).toBe(1);
  });
  it('BH keeps small p-values and drops the rest', () => {
    expect(benjaminiHochberg([0.001, 0.2, 0.8, 0.004], 0.05)).toEqual([true, false, false, true]);
    expect(benjaminiHochberg([0.5, 0.9], 0.05)).toEqual([false, false]);
  });
});

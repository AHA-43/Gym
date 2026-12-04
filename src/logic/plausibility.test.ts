import { describe, expect, it } from 'vitest';
import { checkBodyChange, checkReps, checkWeight } from './plausibility';

describe('checkWeight', () => {
  it('accepts normal progress and unknown history', () => {
    expect(checkWeight(42.5, 40).ok).toBe(true);
    expect(checkWeight(50, undefined).ok).toBe(true);
    expect(checkWeight(60, 40).ok).toBe(true); // exactly +50%
  });
  it('catches a misplaced decimal and suggests the fix', () => {
    const r = checkWeight(400, 40);
    expect(r).toMatchObject({ ok: false, kind: 'typo', suggested: 40 });
    const r2 = checkWeight(4, 40);
    expect(r2).toMatchObject({ ok: false, kind: 'typo', suggested: 40 });
    expect(checkWeight(100, 10)).toMatchObject({ kind: 'typo', suggested: 10 });
  });
  it('asks to confirm a big but plausible jump', () => {
    expect(checkWeight(70, 40)).toMatchObject({ ok: false, kind: 'jump' });
  });
});

describe('checkBodyChange', () => {
  it('flags only unusual changes', () => {
    expect(checkBodyChange('waist', 78, 80).ok).toBe(true);
    expect(checkBodyChange('waist', 95, 80)).toMatchObject({ ok: false, kind: 'jump' });
    expect(checkBodyChange('fat', 40, undefined).ok).toBe(true);
    expect(checkBodyChange('weight', 66, 60)).toMatchObject({ ok: false });
  });
});

describe('checkReps', () => {
  it('suggests a tenth for absurd counts', () => {
    expect(checkReps(12, 12).ok).toBe(true);
    expect(checkReps(100, 12)).toMatchObject({ ok: false, kind: 'typo', suggested: 10 });
  });
});

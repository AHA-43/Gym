import { describe, expect, it } from 'vitest';
import { readiness } from './readinessEngine';

const base = { today: '2026-12-14', habits: [], sessionDates: [], pain7: 0 };
describe('readiness', () => {
  it('no data → normal with low confidence (missing ≠ bad)', () => {
    const r = readiness(base);
    expect(r.level).toBe('normal');
    expect(r.confidence).toBe('low');
  });
  it('low energy + bad sleep → low, with reasons', () => {
    const r = readiness({ ...base, habits: [{ date: '2026-12-13', energy: 'low', sleep: false }] });
    expect(r.level).toBe('low');
    expect(r.reasons.length).toBe(2);
  });
  it('repeated pain alone → low', () => {
    expect(readiness({ ...base, pain7: 2 }).level).toBe('low');
  });
  it('rested with good signs → good', () => {
    const r = readiness({ ...base, habits: [{ date: '2026-12-13', energy: 'high', sleep: true }], sessionDates: ['2026-12-11'] });
    expect(r.level).toBe('good');
  });
  it('three sessions in three days is a minus but not low alone', () => {
    const r = readiness({ ...base, sessionDates: ['2026-12-12', '2026-12-13', '2026-12-14'] });
    expect(r.level).toBe('normal');
  });
});

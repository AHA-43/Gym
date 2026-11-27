import { describe, expect, it } from 'vitest';
import { avgCycleLength, avgPeriodLength, cycleStatus, type Period } from './cycle';

const P = (start: string, end?: string, id = start): Period => ({ id, start, end });

describe('cycle', () => {
  it('defaults with no history', () => {
    expect(avgCycleLength([])).toBe(28);
    expect(avgPeriodLength([])).toBe(5);
    expect(cycleStatus([], '2026-12-01')).toMatchObject({ day: null, phase: null, onPeriod: false });
  });
  it('averages cycle and period length, ignoring outliers', () => {
    const ps = [P('2026-09-01', '2026-09-05'), P('2026-10-01', '2026-10-04'), P('2026-10-31', '2026-11-06'), P('2026-12-25')];
    expect(avgCycleLength(ps.slice(0, 3))).toBe(30);
    expect(avgPeriodLength(ps)).toBe(5);
    // a 90-day gap is ignored
    expect(avgCycleLength([P('2026-01-01'), P('2026-04-01'), P('2026-04-29')])).toBe(28);
  });
  it('on period while a logged period is open', () => {
    const s = cycleStatus([P('2026-12-01')], '2026-12-03');
    expect(s).toMatchObject({ day: 3, onPeriod: true, phase: 'period' });
    expect(s.openPeriod?.start).toBe('2026-12-01');
  });
  it('period ends at the logged end date', () => {
    const s = cycleStatus([P('2026-12-01', '2026-12-04')], '2026-12-05');
    expect(s.onPeriod).toBe(false);
    expect(s.phase).toBe('follicular');
  });
  it('phases across a 28-day cycle and next-start prediction', () => {
    const ps = [P('2026-11-01', '2026-11-05')];
    expect(cycleStatus(ps, '2026-11-14').phase).toBe('ovulation'); // day 14
    expect(cycleStatus(ps, '2026-11-20').phase).toBe('luteal');
    const s = cycleStatus(ps, '2026-11-25');
    expect(s.nextStart).toBe('2026-11-29');
    expect(s.daysUntilNext).toBe(4);
  });
  it('rolls the prediction forward when a period was not logged', () => {
    const s = cycleStatus([P('2026-10-01', '2026-10-05')], '2026-11-10');
    expect(s.nextStart).toBe('2026-11-26');
  });
  it('ignores future-dated periods', () => {
    expect(cycleStatus([P('2027-01-01')], '2026-12-01').day).toBeNull();
  });
});

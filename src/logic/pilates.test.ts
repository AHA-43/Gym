import { describe, expect, it } from 'vitest';
import type { PilatesClass } from '../db/schema';
import { classesThisWeek, pilatesTip } from './pilates';

const c = (date: string, o: Partial<PilatesClass> = {}): PilatesClass => ({
  id: date + (o.kind ?? 'mat'),
  date,
  kind: 'mat',
  loggedAt: 1,
  ...o,
});

describe('pilates', () => {
  it('no tip after an easy class, none for an old class', () => {
    expect(pilatesTip([c('2026-11-29', { feel: 'easy' })], '2026-11-30')).toBeNull();
    expect(pilatesTip([c('2026-11-27', { feel: 'hard' })], '2026-11-30')).toBeNull();
    expect(pilatesTip([], '2026-11-30')).toBeNull();
  });
  it('a hard or sore class yesterday or today gives a gentle suggestion, no blame', () => {
    const a = pilatesTip([c('2026-11-29', { kind: 'reformer', feel: 'hard' })], '2026-11-30')!;
    expect(a).toContain('فورمر');
    expect(a).toContain('أمس');
    expect(a).toContain('خففي');
    expect(pilatesTip([c('2026-11-30', { sore: true })], '2026-11-30')).toContain('اليوم');
  });
  it('counts classes of the last 7 days', () => {
    const list = [c('2026-11-23'), c('2026-11-25'), c('2026-11-30', { kind: 'reformer' })];
    expect(classesThisWeek(list, '2026-11-30').map((x) => x.date)).toEqual(['2026-11-25', '2026-11-30']);
  });
});

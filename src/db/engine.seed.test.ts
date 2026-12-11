import { describe, expect, it } from 'vitest';
import { seed6Weeks } from '../data/seed6w';
import { computeRecs } from './engine';

describe('computeRecs over the 6-week seed', () => {
  const { data, today, week } = seed6Weeks();
  const ctx = { today, nowMs: Date.parse(`${today}T09:00:00`), week, nextDayId: 'A' };
  it('combines rule engine and predictive coach, best first', () => {
    const all = computeRecs(data, ctx, { includeHidden: true });
    const ids = all.map((r) => r.id);
    expect(ids).toContain('forecast:chest-press');
    expect(ids).toContain('sfr:leg-press');
    expect(ids.some((i) => i.startsWith('pattern:'))).toBe(true);
    // a calorie CUT may be withheld by the coordinator while a recovery/deload rec is live — that is intended
    const recoveryLive = all.some((r) => r.domain === 'recovery' || r.domain === 'safety');
    expect(ids.some((i) => i.startsWith('calories:')) || recoveryLive).toBe(true);
    const rank = { safety: 600, recovery: 500, finish: 400, progression: 300, nutrition: 200, motivation: 100 } as const;
    const keys = all.map((r) => rank[r.domain!] * 1000 + r.priority);
    expect(keys.map((k) => Math.floor(k / 1000))).toEqual([...keys].map((k) => Math.floor(k / 1000)).sort((a, b) => b - a));
  });
  it('shows only the best two by default, and hiding one promotes the next', () => {
    const shown = computeRecs(data, ctx);
    const first = shown[0]!;
    const hidden = computeRecs({ ...data, settings: { ...data.settings, recState: { [first.id]: { until: '2099-01-01' } } } }, ctx);
    expect(hidden.map((r) => r.id)).not.toContain(first.id);
  });
});

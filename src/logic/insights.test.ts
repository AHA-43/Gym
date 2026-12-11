import { describe, expect, it } from 'vitest';
import { pickInsight, usualWindow } from './insights';

const base = { today: '2026-12-11', doneDates: ['2026-12-10'], trainedHours: [], energies: [] as ('low' | 'ok' | 'high')[] };

describe('insights', () => {
  it('says nothing when there is nothing honest to say', () => {
    expect(pickInsight(base)).toBeNull();
    expect(pickInsight({ ...base, doneDates: [] })).toBeNull();
  });
  it('welcomes her back after 5+ days without blame, offering a light day', () => {
    const r = pickInsight({ ...base, doneDates: ['2026-12-01', '2026-12-06'] });
    expect(r).toMatchObject({ id: 'comeback', action: 'light' });
    expect(`${r!.title} ${r!.body}`).not.toMatch(/فاتك|تأخرتي|قصرتي/);
    expect(pickInsight({ ...base, doneDates: ['2026-12-07'] })).toBeNull(); // 4 days: normal
  });
  it('low energy two of the last three check-ins suggests a light day', () => {
    expect(pickInsight({ ...base, energies: ['low', 'ok', 'low'] })).toMatchObject({ id: 'low-energy', action: 'light' });
    expect(pickInsight({ ...base, energies: ['low', 'ok', 'high'] })).toBeNull();
  });
  it('only claims a usual time after enough real sessions, and only if most of them agree', () => {
    expect(usualWindow([6, 7, 6, 7])).toBeNull();
    expect(usualWindow([6, 7, 6, 7, 8])).toEqual({ start: 6, share: 1 });
    const hours = [6, 7, 6, 7, 7, 6];
    expect(pickInsight({ ...base, trainedHours: hours })).toMatchObject({ id: 'usual-time' });
    expect(pickInsight({ ...base, trainedHours: hours, reminderHour: 7 })).toBeNull();
    expect(pickInsight({ ...base, trainedHours: [6, 12, 18, 21, 9, 15] })).toBeNull();
  });
  it('a comeback beats the other hints', () => {
    expect(pickInsight({ ...base, doneDates: ['2026-11-20'], energies: ['low', 'low'] })?.id).toBe('comeback');
  });
});

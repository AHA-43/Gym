import { describe, expect, it } from 'vitest';
import { dayKind, daySeed, isDue, localNow, reminderMessage, validRecordInput, type ReminderRecord } from './reminders';

const rec = (o: Partial<ReminderRecord> = {}): ReminderRecord => ({
  id: 'x',
  subscription: { endpoint: 'https://push.example/abc', keys: { p256dh: 'p', auth: 'a' } },
  hour: 17,
  tz: 'Asia/Riyadh',
  name: 'اسما',
  days: 'all',
  createdAt: 0,
  ...o,
});

describe('reminders', () => {
  it('local time in Riyadh (UTC+3)', () => {
    // 2026-12-13 14:30 UTC = 17:30 Riyadh, Sunday
    expect(localNow(new Date('2026-12-13T14:30:00Z'), 'Asia/Riyadh')).toEqual({ date: '2026-12-13', hour: 17, weekday: 0 });
    // 22:30 UTC Saturday = 01:30 Sunday in Riyadh
    expect(localNow(new Date('2026-12-12T22:30:00Z'), 'Asia/Riyadh')).toMatchObject({ date: '2026-12-13', hour: 1, weekday: 0 });
  });
  it('day kinds follow the plan', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(dayKind)).toEqual(['A', 'rest', 'B', 'rest', 'C', 'rest', 'D']);
  });
  it('due in the chosen hour, once a day, up to 2 h late', () => {
    const now = { date: '2026-12-13', hour: 17, weekday: 0 };
    expect(isDue(rec(), now)).toBe(true);
    expect(isDue(rec(), { ...now, hour: 16 })).toBe(false);
    expect(isDue(rec(), { ...now, hour: 19 })).toBe(true);
    expect(isDue(rec(), { ...now, hour: 20 })).toBe(false);
    expect(isDue(rec({ lastSent: '2026-12-13' }), now)).toBe(false);
  });
  it('no nudge after she already trained today', () => {
    expect(isDue(rec({ doneDate: '2026-12-13' }), { date: '2026-12-13', hour: 17, weekday: 0 })).toBe(false);
  });
  it('"training days only" skips rest days', () => {
    expect(isDue(rec({ days: 'training' }), { date: '2026-12-14', hour: 17, weekday: 1 })).toBe(false);
    expect(isDue(rec({ days: 'training' }), { date: '2026-12-19', hour: 17, weekday: 6 })).toBe(true);
  });
  it('messages use her name and the day, rotate daily', () => {
    const m = reminderMessage('اسما', 'A', 3);
    expect(`${m.title} ${m.body}`).toContain('اسما');
    expect(reminderMessage('', 'A', 4).body).toContain('يوم الأرداف والظهر');
    expect(reminderMessage('', 'rest', 0).title).toContain('اسما');
    expect(reminderMessage('اسما', 'D', 1).title).not.toContain('{');
    expect(daySeed('2026-12-14') - daySeed('2026-12-13')).toBe(1);
  });
  it('validates subscription input', () => {
    const ok = { subscription: { endpoint: 'https://web.push.apple.com/x', keys: { p256dh: 'p', auth: 'a' } }, hour: 17, tz: 'Asia/Riyadh', name: 'اسما', days: 'all' };
    expect(validRecordInput(ok)).toBe(true);
    expect(validRecordInput({ ...ok, hour: 24 })).toBe(false);
    expect(validRecordInput({ ...ok, subscription: { endpoint: 'http://x', keys: { p256dh: 'p', auth: 'a' } } })).toBe(false);
    expect(validRecordInput({ ...ok, days: 'sometimes' })).toBe(false);
    expect(validRecordInput(null)).toBe(false);
  });
});

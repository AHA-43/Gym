import { describe, expect, it } from 'vitest';
import { REMINDER_AT, dayKind, daySeed, isDue, localNow, reminderMessage, validRecordInput, type ReminderRecord } from './reminders';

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
    expect(localNow(new Date('2026-12-13T14:30:00Z'), 'Asia/Riyadh')).toEqual({ date: '2026-12-13', hour: 17, minute: 30, weekday: 0 });
    // 22:30 UTC Saturday = 01:30 Sunday in Riyadh
    expect(localNow(new Date('2026-12-12T22:30:00Z'), 'Asia/Riyadh')).toMatchObject({
      date: '2026-12-13',
      hour: 1,
      minute: 30,
      weekday: 0,
    });
  });
  it('no fixed weekdays: every day is a training nudge', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(dayKind)).toEqual(Array(7).fill('train'));
  });
  it('due in the chosen hour, once a day, up to 2 h late', () => {
    const now = { date: '2026-12-13', hour: 17, minute: 0, weekday: 0 };
    expect(isDue(rec(), now)).toBe(true);
    expect(isDue(rec(), { ...now, hour: 16 })).toBe(false);
    expect(isDue(rec(), { ...now, hour: 19 })).toBe(true);
    expect(isDue(rec(), { ...now, hour: 20 })).toBe(false);
    expect(isDue(rec({ lastSent: '2026-12-13' }), now)).toBe(false);
  });
  it('a 6:30 reminder fires from 6:30, not at 6:00, and up to 2 h late', () => {
    const r = rec({ hour: 6, minute: 30 });
    const at = (hour: number, minute: number) => ({ date: '2026-12-13', hour, minute, weekday: 0 });
    expect(isDue(r, at(6, 0))).toBe(false);
    expect(isDue(r, at(6, 30))).toBe(true);
    expect(isDue(r, at(8, 30))).toBe(true);
    expect(isDue(r, at(8, 31))).toBe(false);
  });
  it('no nudge after she already trained today', () => {
    expect(isDue(rec({ doneDate: '2026-12-13' }), { date: '2026-12-13', hour: 17, minute: 0, weekday: 0 })).toBe(false);
  });
  it('messages use her name, never mention a weekday, rotate daily', () => {
    const m = reminderMessage('اسما', 'train', 3);
    expect(`${m.title} ${m.body}`).toContain('اسما');
    expect(reminderMessage('', 'train', 0).title).toContain('اسما');
    for (let i = 0; i < 12; i++) {
      const x = reminderMessage('اسما', 'train', i);
      expect(`${x.title} ${x.body}`).not.toMatch(/\{|الأحد|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة|السبت/);
    }
    expect(daySeed('2026-12-14') - daySeed('2026-12-13')).toBe(1);
  });
  it('validates subscription input', () => {
    const ok = {
      subscription: { endpoint: 'https://web.push.apple.com/x', keys: { p256dh: 'p', auth: 'a' } },
      hour: 17,
      tz: 'Asia/Riyadh',
      name: 'اسما',
      days: 'all',
    };
    expect(validRecordInput(ok)).toBe(true);
    expect(validRecordInput({ ...ok, hour: 24 })).toBe(false);
    expect(validRecordInput({ ...ok, hour: 6, minute: 30 })).toBe(true);
    expect(validRecordInput({ ...ok, minute: 17 })).toBe(false);
    expect(validRecordInput({ ...ok, subscription: { endpoint: 'http://x', keys: { p256dh: 'p', auth: 'a' } } })).toBe(false);
    expect(validRecordInput({ ...ok, days: 'sometimes' })).toBe(false);
    expect(validRecordInput(null)).toBe(false);
  });
});

describe('fixed 6:30 slot', () => {
  it('an old 5:30 record is treated as 6:30 by the server', () => {
    const old = { ...rec({ hour: 5, minute: 30 }), ...REMINDER_AT };
    const at = (hour: number, minute: number) => ({ date: '2026-12-13', hour, minute, weekday: 0 });
    expect(isDue(old, at(5, 38))).toBe(false);
    expect(isDue(old, at(6, 29))).toBe(false);
    expect(isDue(old, at(6, 30))).toBe(true);
  });
});

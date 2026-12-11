import { afterEach, describe, expect, it, vi } from 'vitest';
import { seed6Weeks } from '../data/seed6w';
import { parseMealLocal, totals } from '../logic/mealParser';
import { localEmergencyPlan, parseSituation } from '../logic/emergencyPlan';
import { localBrief, summarizeWeek } from '../logic/weeklyBrief';
import { parseJsonLoose, validBrief, validEmergency, validMeal } from '../../api/_lib/aiSchemas';
import { emergencyPlan, parseMeal, weeklyBrief } from './aiAssistantService';

afterEach(() => vi.unstubAllGlobals());

describe('meal parser (offline)', () => {
  it('reads quantities in Arabic words and digits', () => {
    const { estimate, unknown } = parseMealLocal('٢ بيض و نص كوب رز وتمرتين');
    expect(unknown).toEqual([]);
    expect(estimate.items.map((i) => i.nameAr)).toEqual(['بيض مسلوق/مقلي', 'رز مطبوخ', 'تمر']);
    const t = totals(estimate);
    expect(t.kcal).toBe(Math.round(2 * 78 + 0.5 * 205 + 2 * 23));
    expect(t.proteinG).toBeGreaterThan(10);
  });
  it('handles grams and reports what it does not know', () => {
    const { estimate, unknown } = parseMealLocal('150 جرام دجاج، سلطة، طبق مجهول');
    expect(estimate.items[0]!.kcal).toBe(Math.round(200 * (150 / 120)));
    expect(unknown).toEqual(['طبق مجهول']);
  });
  it('longest keyword wins: Greek yogurt is not plain yogurt', () => {
    expect(parseMealLocal('زبادي يوناني').estimate.items[0]!.nameAr).toBe('زبادي يوناني');
  });
});

describe('emergency plan (offline)', () => {
  it('understands time and equipment', () => {
    expect(parseSituation('عندي 20 دقيقة بس')).toMatchObject({ minutes: 20, noEquipment: false });
    expect(parseSituation('مسافرة وفي الفندق ما في اجهزة نص ساعة')).toMatchObject({ minutes: 30, noEquipment: true, travel: true });
  });
  it('gives a bodyweight plan without equipment and a trimmed gym session with it', () => {
    const home = localEmergencyPlan('في فندق بدون أجهزة 30 دقيقة', { week: 3, nextDayId: 'C' });
    expect(home.titleAr).toMatch(/بدون أجهزة/);
    const gym = localEmergencyPlan('وقتي ضيق 20 دقيقة', { week: 3, nextDayId: 'C' });
    expect(gym.items.length).toBeGreaterThanOrEqual(2);
    expect(gym.items.length).toBeLessThanOrEqual(4);
    expect(gym.items.every((i) => i.sets === 2)).toBe(true);
  });
});

describe('weekly brief (offline)', () => {
  const { data, today, week } = seed6Weeks();
  const s = summarizeWeek(data, today, week);
  it('summarises with numbers only', () => {
    expect(s.sessionsDone).toBe(4);
    expect(JSON.stringify(s)).not.toMatch(/اسما/);
    expect(s.nutritionDaysLogged).toBe(7);
  });
  it('writes exactly three non-empty points', () => {
    const b = localBrief(s);
    expect(validBrief(b)).not.toBeNull();
    expect(b.wins).toMatch(/4 من 4/);
  });
  it('is gentle when she did nothing', () => {
    const b = localBrief({ ...s, sessionsDone: 0, prs: [], topGain: undefined, fatigueWarnings: [], musclesUnderMev: [] });
    expect(b.decision).toMatch(/خفيفة/);
    expect(b.wins).not.toMatch(/فشل|تقصير/);
  });
});

describe('validators', () => {
  it('reject malformed or out-of-range model output', () => {
    expect(validBrief({ wins: 'a', fixes: 'b' })).toBeNull();
    expect(validMeal({ items: [{ nameAr: 'x', kcal: 99999, proteinG: 1, carbsG: 1, fatG: 1 }] })).toBeNull();
    expect(validEmergency({ titleAr: 't', minutes: 30, items: [{ nameAr: 'x', sets: 3, repsAr: '10' }] })).toBeNull(); // needs ≥2 items
  });
  it('parses JSON wrapped in prose', () => {
    expect(parseJsonLoose('هاك:\n```json\n{"a":1}\n```')).toEqual({ a: 1 });
  });
});

describe('aiAssistantService', () => {
  const ctx = { week: 3, nextDayId: 'A' as const };
  it('never touches the network when AI is off', async () => {
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    const r = await emergencyPlan('20 دقيقة', ctx, false);
    expect(r.source).toBe('local');
    expect(f).not.toHaveBeenCalled();
  });
  it('uses the AI answer when it validates', async () => {
    const brief = { wins: 'ا', fixes: 'ب', decision: 'ج' };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ result: brief }) }));
    const r = await weeklyBrief(summarizeWeek(seed6Weeks().data, '2026-12-14', 7), true);
    expect(r).toEqual({ value: brief, source: 'ai' });
  });
  it('falls back locally on a bad answer, an error status, or a thrown fetch', async () => {
    const s = summarizeWeek(seed6Weeks().data, '2026-12-14', 7);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ result: { nope: 1 } }) }));
    expect((await weeklyBrief(s, true)).source).toBe('local');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503, json: async () => ({}) }));
    expect((await weeklyBrief(s, true)).source).toBe('local');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    expect((await weeklyBrief(s, true)).source).toBe('local');
  });
  it('a photo without AI cannot be read, and says so instead of guessing', async () => {
    const r = await parseMeal({ image: 'data:image/jpeg;base64,AAAA' }, false);
    expect(r.source).toBe('local');
    expect(r.value.items).toHaveLength(0);
    expect(r.unknown[0]).toMatch(/صورة/);
  });
});

import { beforeEach, describe, expect, it } from 'vitest';
import { clearAll, exportAll, importAll, validateBackup } from './backup';
import {
  applyLight,
  createSession,
  ensureSettings,
  getActiveSession,
  markDayDone,
  historyFor,
  lastPerformance,
  logSet,
  deleteSession,
  restoreSession,
  startPeriod,
  suggestionFor,
  updateSettings,
} from './repo';
import { db } from './schema';

beforeEach(async () => {
  await clearAll();
});

describe('repo', () => {
  it('first run: settings are created and InBody baseline is seeded as approximate', async () => {
    const s = await ensureSettings('2026-11-27');
    expect(s.onboarded).toBe(false);
    const scans = await db.inbody.toArray();
    expect(scans).toHaveLength(1);
    expect(scans[0]).toMatchObject({ fatPct: 40.5, approximate: true });
  });

  it('creates a session with honesty slot only in test weeks and only once per week', async () => {
    const a = await createSession({ dayId: 'A', date: '2026-12-20', week: 4 });
    const main = a.blocks[0]!;
    expect(main.type === 'lift' && main.slots.filter((s) => s.honesty).map((s) => s.exerciseId)).toEqual(['chest-press']);
    await db.sessions.update(a.id, { status: 'done' });
    const b = await createSession({ dayId: 'B', date: '2026-12-22', week: 4 });
    const mainB = b.blocks[0]!;
    expect(mainB.type === 'lift' && mainB.slots.some((s) => s.honesty)).toBe(false);
  });

  it('returns the existing active session instead of creating a second one', async () => {
    const a = await createSession({ dayId: 'A', date: '2026-12-06', week: 2 });
    const b = await createSession({ dayId: 'B', date: '2026-12-08', week: 2 });
    expect(b.id).toBe(a.id);
  });

  it('light toggle reduces sets by one and hides honesty; toggling back restores', async () => {
    const s = await createSession({ dayId: 'A', date: '2026-12-20', week: 4 });
    const l = applyLight(s, true);
    const b = l.blocks[0]!;
    expect(b.type === 'lift' && b.slots.map((x) => x.sets)).toEqual([2, 2, 1, 1, 1]);
    expect(b.type === 'lift' && b.slots.some((x) => x.honesty)).toBe(false);
    const back = applyLight(l, false).blocks[0]!;
    expect(back.type === 'lift' && back.slots.map((x) => x.sets)).toEqual([3, 3, 2, 2, 2]);
    expect(back.type === 'lift' && back.slots.some((x) => x.honesty)).toBe(true);
  });

  it('logs sets, builds history, suggests an increase, flags PRs', async () => {
    const s1 = await createSession({ dayId: 'A', date: '2026-12-27', week: 5 });
    for (let i = 0; i < 3; i++)
      await logSet({
        session: s1,
        blockIndex: 0,
        slotIndex: 2,
        setIndex: i,
        exerciseId: 'lat-pulldown',
        slotExerciseId: 'lat-pulldown',
        weight: 15,
        reps: 12,
        isAlternative: false,
        kind: 'work',
      });
    await db.sessions.update(s1.id, { status: 'done' });
    const h = await historyFor('lat-pulldown');
    expect(h).toHaveLength(1);
    expect(h[0]!.plannedSets).toBe(3);
    expect(await lastPerformance('lat-pulldown')).toMatchObject({ weight: 15, reps: 12 });
    const sug = await suggestionFor('lat-pulldown', [10, 12]);
    expect(sug).toMatchObject({ kind: 'increase', weight: 17.5 });

    const s2 = await createSession({ dayId: 'C', date: '2026-12-31', week: 5 });
    const pr = await logSet({
      session: s2,
      blockIndex: 0,
      slotIndex: 4,
      setIndex: 0,
      exerciseId: 'lat-pulldown',
      slotExerciseId: 'lat-pulldown',
      weight: 17.5,
      reps: 10,
      isAlternative: false,
      kind: 'work',
    });
    expect(pr.isPR).toBe(true);
  });

  it('light-day sessions are excluded from progression', async () => {
    const s = await createSession({ dayId: 'A', date: '2026-12-27', week: 5, light: true });
    for (let i = 0; i < 2; i++)
      await logSet({
        session: s,
        blockIndex: 0,
        slotIndex: 0,
        setIndex: i,
        exerciseId: 'hip-thrust',
        slotExerciseId: 'hip-thrust',
        weight: 20,
        reps: 12,
        isAlternative: false,
        kind: 'work',
      });
    expect((await historyFor('hip-thrust'))[0]!.excluded).toBe(true);
    expect((await suggestionFor('hip-thrust', [10, 12])).kind).toBe('hold-light');
  });
});

describe('cycle-aware sessions', () => {
  it('a session during period days is flagged and never triggers an increase', async () => {
    await ensureSettings('2026-11-27');
    await updateSettings({ cycleTracking: true });
    await startPeriod('2026-12-26');
    const s = await createSession({ dayId: 'A', date: '2026-12-27', week: 5 });
    expect(s.period).toBe(true);
    for (let i = 0; i < 3; i++)
      await logSet({
        session: s,
        blockIndex: 0,
        slotIndex: 2,
        setIndex: i,
        exerciseId: 'lat-pulldown',
        slotExerciseId: 'lat-pulldown',
        weight: 15,
        reps: 12,
        isAlternative: false,
        kind: 'work',
      });
    expect((await suggestionFor('lat-pulldown', [10, 12])).kind).toBe('hold-light');
  });
  it('without opt-in the cycle is ignored', async () => {
    await ensureSettings('2026-11-27');
    await startPeriod('2026-12-26');
    const s = await createSession({ dayId: 'A', date: '2026-12-27', week: 5 });
    expect(s.period).toBeUndefined();
  });
});

describe('delete session', () => {
  it('removes the session and its sets, and undo restores them', async () => {
    const s = await createSession({ dayId: 'A', date: '2026-11-29', week: 1 });
    await logSet({
      session: s,
      blockIndex: 0,
      slotIndex: 0,
      setIndex: 0,
      exerciseId: 'hip-thrust',
      slotExerciseId: 'hip-thrust',
      weight: 10,
      reps: 12,
      isAlternative: false,
      kind: 'work',
    });
    const snap = await deleteSession(s.id);
    expect(await db.sessions.count()).toBe(0);
    expect(await db.sets.count()).toBe(0);
    expect(await historyFor('hip-thrust')).toEqual([]);
    await restoreSession(snap!);
    expect(await db.sets.count()).toBe(1);
    expect(await deleteSession('nope')).toBeNull();
  });
});

describe('backup', () => {
  it('round-trips export → validate → import', async () => {
    await ensureSettings('2026-11-27');
    await db.measurements.put({ id: 'm1', date: '2026-11-29', waistCm: 84 });
    const file = await exportAll();
    const parsed = JSON.parse(JSON.stringify(file)) as unknown;
    const v = validateBackup(parsed);
    expect(v.ok).toBe(true);
    if (!v.ok) return;
    expect(v.counts.measurements).toBe(1);
    await clearAll();
    expect(await db.measurements.count()).toBe(0);
    await importAll(v.file);
    expect(await db.measurements.get('m1')).toMatchObject({ waistCm: 84 });
  });

  it('rejects foreign or broken files with a friendly Arabic message', () => {
    expect(validateBackup({ hello: 1 })).toMatchObject({ ok: false });
    expect(validateBackup({ app: 'khotati', version: 99, data: {} })).toMatchObject({ ok: false });
    expect(validateBackup({ app: 'khotati', version: 1, data: { sets: [{ id: 'x', weight: 'heavy' }] } })).toMatchObject({
      ok: false,
    });
    expect(validateBackup({ app: 'khotati', version: 1, data: {} })).toMatchObject({ ok: true });
  });

  it('markDayDone puts a done, hand-made session on a past day', async () => {
    const s = await markDayDone({ date: '2026-11-30', dayId: 'A', week: 1 });
    const got = await db.sessions.get(s.id);
    expect(got).toMatchObject({ date: '2026-11-30', dayId: 'A', status: 'done', manual: true, blocks: [] });
    expect(await getActiveSession()).toBeUndefined();
  });
});

describe('accepted predictive decisions reach the next session', () => {
  it('trim-set removes one work set once, then is consumed', async () => {
    await ensureSettings('2026-12-14');
    await updateSettings({ trimSets: ['chest-press'] });
    const a = await createSession({ dayId: 'A', date: '2026-12-14', week: 6 });
    const slot = (a.blocks[0] as Extract<(typeof a.blocks)[number], { type: 'lift' }>).slots.find((s) => s.exerciseId === 'chest-press')!;
    expect(slot.sets).toBe(2);
    expect((await db.settings.get('app'))?.trimSets).toEqual([]);
    await db.sessions.update(a.id, { status: 'done' });
    const b = await createSession({ dayId: 'A', date: '2026-12-16', week: 6 });
    expect(
      (b.blocks[0] as Extract<(typeof b.blocks)[number], { type: 'lift' }>).slots.find((s) => s.exerciseId === 'chest-press')!.sets,
    ).toBe(3);
  });

  it('swap uses the alternative she prefers on that machine, not just the first', async () => {
    await ensureSettings('2026-12-14');
    const { alternativesOf, getExercise } = await import('../data/exercises');
    const alts = alternativesOf(getExercise('leg-press'));
    expect(alts.length).toBeGreaterThan(1);
    const pick = alts[alts.length - 1]!;
    await db.machineSettings.put({ exerciseId: 'leg-press', preferredAltId: pick.id, updatedAt: 1 });
    await updateSettings({ preferAlt: ['leg-press'] });
    const c = await createSession({ dayId: 'C', date: '2026-12-18', week: 3 });
    const slot = (c.blocks[0] as Extract<(typeof c.blocks)[number], { type: 'lift' }>).slots.find((s) => s.exerciseId === 'leg-press')!;
    expect(slot).toMatchObject({ useAlt: true, altId: pick.id });
  });
});

import { describe, expect, it } from 'vitest';
import { DAYS, SATURDAY_ARMS } from './days';
import { EXERCISES, activeExercise, alternativesOf, findExercise, getExercise, videoUrl } from './exercises';
import { SETUP } from './setup';

describe('content integrity', () => {
  it('day A keeps its two cable exercises (pulldown, triceps) back to back', () => {
    const ids = DAYS.A.exercises.map((e) => e.exerciseId);
    expect(ids.indexOf('triceps-pushdown') - ids.indexOf('lat-pulldown')).toBe(1);
  });

  it('every template references a known exercise', () => {
    for (const d of Object.values(DAYS)) for (const t of d.exercises) expect(findExercise(t.exerciseId)).toBeDefined();
    for (const t of SATURDAY_ARMS) expect(findExercise(t.exerciseId)).toBeDefined();
  });
  it('every alternative id resolves', () => {
    for (const e of EXERCISES) if (e.alternativeId) expect(findExercise(e.alternativeId)).toBeDefined();
  });
  it('every main exercise has 2+ distinct alternatives, abs 1+, none pointing at itself', () => {
    for (const e of EXERCISES.filter((x) => x.kind === 'main' || x.kind === 'abs')) {
      const alts = alternativesOf(e);
      expect(alts.length, e.id).toBeGreaterThanOrEqual(e.kind === 'main' ? 2 : 1);
      expect(alts.map((a) => a.id)).not.toContain(e.id);
      expect(new Set(alts.map((a) => a.id)).size).toBe(alts.length);
    }
  });
  it('activeExercise picks the chosen alternative, else the primary', () => {
    const base = { exerciseId: 'lateral-raise', useAlt: true };
    expect(activeExercise({ ...base }).id).toBe('cable-lateral-raise');
    expect(activeExercise({ ...base, altId: 'reverse-pec-deck' }).id).toBe('reverse-pec-deck');
    expect(activeExercise({ exerciseId: 'lateral-raise', useAlt: false, altId: 'reverse-pec-deck' }).id).toBe('lateral-raise');
  });
  it('training days have 5 exercises each; ids unique', () => {
    expect(DAYS.A.exercises).toHaveLength(5);
    expect(DAYS.B.exercises).toHaveLength(5);
    expect(DAYS.C.exercises).toHaveLength(5);
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length);
  });
  it('main exercises have start weight, targets and 3 steps', () => {
    for (const e of EXERCISES.filter((x) => x.kind === 'main')) {
      expect(e.startKg).toBeGreaterThan(0);
      expect(e.targets).toBeDefined();
      expect(e.steps).toHaveLength(3);
      expect(e.addedContent).toBeUndefined();
    }
  });
  it('+5 kg step only on leg press, hip thrust, abduction', () => {
    const five = EXERCISES.filter((e) => e.kind === 'main' && e.stepKg === 5).map((e) => e.id);
    expect(five.sort()).toEqual(['hip-abduction', 'hip-thrust', 'leg-press']);
  });
  it('no dumbbells or free weights anywhere in the exercise names', () => {
    for (const e of EXERCISES) expect(`${e.nameAr} ${e.nameEn}`).not.toMatch(/dumbbell|دمبل|barbell/i);
  });
  it('video url is a YouTube search with encoded Arabic + English', () => {
    const u = videoUrl(getExercise('leg-press'));
    expect(u.startsWith('https://www.youtube.com/results?search_query=')).toBe(true);
    expect(decodeURIComponent(u)).toContain('شرح تمرين جهاز دفع الأرجل Leg Press الطريقة الصحيحة');
  });
  it('getExercise throws on unknown id', () => {
    expect(() => getExercise('nope')).toThrow();
  });
});

describe('setup guides', () => {
  it('every exercise has a setup guide with a check', () => {
    for (const e of EXERCISES) {
      const g = SETUP[e.id];
      expect(g, e.id).toBeDefined();
      expect(g!.items.length).toBeGreaterThan(0);
      expect(g!.check.length).toBeGreaterThan(5);
    }
  });
});

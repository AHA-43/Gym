import { describe, expect, it } from 'vitest';
import exerciseMap from '../../exercise-map.json';
import { EXERCISES } from './exercises';
import { HOME_EXERCISES } from './home';
import { EXERCISE_AR } from './exerciseInfoAr';
import { getExerciseInfo } from './exerciseInfo';
import { photosFor } from './exercisePhotos';

const map = exerciseMap as Record<string, { dataset: string | null; confidence: string; status: string; photoOnly?: boolean }>;
const ALL_IDS = [...EXERCISES.map((e) => e.id), ...Object.keys(HOME_EXERCISES), 'treadmill', 'elliptical', 'bike'];

describe('exercise photos (free-exercise-db)', () => {
  it('the map covers every exercise in the app (37) and nothing else', () => {
    expect(Object.keys(map).sort()).toEqual([...ALL_IDS].sort());
    expect(ALL_IDS).toHaveLength(37);
  });
  it('imported entries have photos, Arabic steps and tips; others keep their SVG', () => {
    for (const [id, m] of Object.entries(map)) {
      const info = getExerciseInfo(id);
      if (m.status === 'import') {
        expect(photosFor(id).length, id).toBeGreaterThan(0);
        expect(info.media, id).toBe('photo');
        if (m.photoOnly) {
          // photo is a visual only: none of the dataset's text is copied
          expect(info.photoOnly, id).toBe(true);
          expect(info.instructionsEn, id).toEqual([]);
          expect(info.equipment, id).toBeUndefined();
        } else {
          expect(EXERCISE_AR[id]?.instructions_ar.length, `${id} needs Arabic`).toBeGreaterThan(0);
          expect(EXERCISE_AR[id]?.tips.mistakes.length, id).toBeGreaterThanOrEqual(2);
          expect(info.primary.length, id).toBeGreaterThan(0);
        }
      } else {
        expect(info.media, id).toBe('svg');
      }
    }
  });
  it('same Arabic word for the same muscle', () => {
    const a = getExerciseInfo('leg-curl').primary[0]!.ar;
    expect(getExerciseInfo('leg-curl-other').primary[0]!.ar).toBe(a);
  });
});

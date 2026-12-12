import generated from './exerciseInfo.generated.json';
import { EXERCISE_AR, type Tips } from './exerciseInfoAr';
import { EQUIPMENT_LABEL_AR, FORCE_LABEL_AR, LEVEL_LABEL_AR, MECHANIC_LABEL_AR, MUSCLE_LABEL_AR } from './exerciseLabels';
import { photosFor } from './exercisePhotos';

interface Raw {
  datasetId?: string;
  photoOnly?: boolean;
  level?: string | null;
  equipment?: string | null;
  mechanic?: string | null;
  force?: string | null;
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
  instructions?: string[];
}

export interface ExerciseInfo {
  media: 'photo' | 'svg';
  /** The photo is a visual only: the app keeps its own text (no dataset equipment/instructions). */
  photoOnly?: boolean;
  photos: readonly string[];
  level?: { en: string; ar: string };
  equipment?: { en: string; ar: string };
  mechanic?: { en: string; ar: string };
  force?: { en: string; ar: string };
  primary: { en: string; ar: string }[];
  secondary: { en: string; ar: string }[];
  instructionsEn: string[];
  instructionsAr: string[];
  tips?: Tips;
}

const pair = (v: string | null | undefined, dict: Record<string, string>) => (v ? { en: v, ar: dict[v] ?? v } : undefined);
const muscles = (ids: readonly string[]) => ids.map((m) => ({ en: m, ar: MUSCLE_LABEL_AR[m] ?? m }));

/** Photo-based info for an exercise id, or `media: 'svg'` (old illustration) when it has no photo. */
export function getExerciseInfo(id: string): ExerciseInfo {
  const photos = photosFor(id);
  const raw = (generated as unknown as Record<string, Raw>)[id];
  if (photos.length === 0 || !raw) return { media: 'svg', photos: [], primary: [], secondary: [], instructionsEn: [], instructionsAr: [] };
  if (raw.photoOnly) return { media: 'photo', photoOnly: true, photos, primary: [], secondary: [], instructionsEn: [], instructionsAr: [] };
  const ar = EXERCISE_AR[id];
  return {
    media: 'photo',
    photos,
    level: pair(raw.level, LEVEL_LABEL_AR),
    equipment: pair(raw.equipment ?? 'body only', EQUIPMENT_LABEL_AR),
    mechanic: pair(raw.mechanic, MECHANIC_LABEL_AR),
    force: pair(raw.force, FORCE_LABEL_AR),
    primary: muscles(ar?.primaryOverride ?? raw.primaryMuscles ?? []),
    secondary: muscles(ar?.secondaryOverride ?? raw.secondaryMuscles ?? []),
    instructionsEn: (raw.instructions ?? []).map((s) => s.replace(/^\d+\.\s*/, '')),
    instructionsAr: ar?.instructions_ar ?? [],
    tips: ar?.tips,
  };
}

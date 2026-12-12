/** Muscle groups for the weekly volume radar (primary set = 1.0, helper set = 0.5). */
export type MuscleId = 'glutes' | 'quads' | 'hamstrings' | 'back' | 'chest' | 'shoulders' | 'biceps' | 'triceps' | 'abs' | 'abductors';

export const MUSCLE_AR: Record<MuscleId, string> = {
  glutes: 'الأرداف',
  quads: 'مقدمة الفخذ',
  hamstrings: 'خلفية الفخذ',
  back: 'الظهر',
  chest: 'الصدر',
  shoulders: 'الأكتاف',
  biceps: 'الباي',
  triceps: 'التراي',
  abs: 'البطن',
  abductors: 'جانب الأرداف',
};

/**
 * Volume landmarks, sets per week. MEV = the least that still grows the muscle.
 * Big muscles use 8 (the brief). Small muscles that also work as helpers in other lifts
 * (arms, shoulders, abs) use 4, otherwise the radar would nag about them every week.
 */
export const MEV: Record<MuscleId, number> = {
  glutes: 8,
  quads: 8,
  hamstrings: 8,
  back: 8,
  chest: 8,
  abductors: 6,
  shoulders: 4,
  biceps: 4,
  triceps: 4,
  abs: 4,
};
export const MAV_HIGH = 20;
export const MRV = 22;

export interface MuscleLoad {
  primary: readonly MuscleId[];
  helpers?: readonly MuscleId[];
}

/** Exercise id → muscles it trains (alternatives included, so swapping never loses volume). */
export const EXERCISE_MUSCLES: Record<string, MuscleLoad> = {
  'hip-thrust': { primary: ['glutes'], helpers: ['hamstrings'] },
  'leg-curl': { primary: ['hamstrings'] },
  'lat-pulldown': { primary: ['back'], helpers: ['biceps'] },
  'chest-press': { primary: ['chest'], helpers: ['triceps', 'shoulders'] },
  'triceps-pushdown': { primary: ['triceps'] },
  'seated-cable-row': { primary: ['back'], helpers: ['biceps', 'shoulders'] },
  'shoulder-press': { primary: ['shoulders'], helpers: ['triceps'] },
  'lateral-raise': { primary: ['shoulders'] },
  'biceps-curl': { primary: ['biceps'] },
  'leg-press': { primary: ['quads', 'glutes'] },
  'hip-abduction': { primary: ['abductors'], helpers: ['glutes'] },
  'close-grip-pulldown': { primary: ['back'], helpers: ['biceps'] },
  'ab-crunch': { primary: ['abs'] },
  'pallof-press': { primary: ['abs'] },
  'high-foot-leg-press': { primary: ['glutes', 'hamstrings'], helpers: ['quads'] },
  'leg-curl-other': { primary: ['hamstrings'] },
  'seated-row-machine': { primary: ['back'], helpers: ['biceps'] },
  'pec-deck': { primary: ['chest'] },
  'reverse-pec-deck': { primary: ['shoulders'], helpers: ['back'] },
  'seated-dip': { primary: ['triceps'], helpers: ['chest'] },
  'cable-lateral-raise': { primary: ['shoulders'] },
  'cable-curl': { primary: ['biceps'] },
  'leg-extension': { primary: ['quads'] },
  'cable-hip-abduction': { primary: ['abductors'], helpers: ['glutes'] },
};

/** Illustration-only muscle maps for home exercises (they are not counted in weekly volume). */
export const HOME_MUSCLES: Record<string, MuscleLoad> = {
  'home-glute-bridge': { primary: ['glutes'], helpers: ['hamstrings'] },
  'home-squat': { primary: ['quads', 'glutes'] },
  'home-lunge': { primary: ['quads', 'glutes'] },
  'home-leg-raise': { primary: ['abs'] },
  'home-donkey-kick': { primary: ['glutes'] },
  'home-pushup': { primary: ['chest'], helpers: ['triceps', 'shoulders'] },
  'home-plank': { primary: ['abs'], helpers: ['shoulders'] },
  'home-bird-dog': { primary: ['back', 'glutes'], helpers: ['abs'] },
  'home-dead-bug': { primary: ['abs'] },
  'home-superman': { primary: ['back'], helpers: ['glutes'] },
};

/** Exercises that load the legs heavily (for the recovery guard). */
export const LEG_EXERCISES: ReadonlySet<string> = new Set([
  'leg-press',
  'high-foot-leg-press',
  'hip-thrust',
  'leg-curl',
  'leg-curl-other',
  'leg-extension',
  'hip-abduction',
  'cable-hip-abduction',
]);

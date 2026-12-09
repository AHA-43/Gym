/** Inclusive rep range, e.g. [10, 12]. */
export type RepRange = readonly [number, number];

export type ExerciseKind = 'main' | 'alternative' | 'abs';

export type IllustrationKey =
  | 'hip-thrust'
  | 'leg-curl'
  | 'lat-pulldown'
  | 'chest-press'
  | 'triceps-pushdown'
  | 'seated-cable-row'
  | 'shoulder-press'
  | 'lateral-raise'
  | 'biceps-curl'
  | 'leg-press'
  | 'hip-abduction'
  | 'close-grip-pulldown'
  | 'ab-crunch'
  | 'pallof-press'
  | 'high-foot-leg-press'
  | 'leg-curl-other'
  | 'seated-row-machine'
  | 'pec-deck'
  | 'reverse-pec-deck'
  | 'seated-dip'
  | 'cable-lateral-raise'
  | 'cable-curl'
  | 'leg-extension'
  | 'cable-hip-abduction'
  | 'treadmill'
  | 'elliptical'
  | 'bike'
  | 'home-glute-bridge'
  | 'home-squat'
  | 'home-lunge'
  | 'home-leg-raise'
  | 'home-donkey-kick'
  | 'home-pushup'
  | 'home-plank'
  | 'home-bird-dog'
  | 'home-dead-bug'
  | 'home-superman';

export interface ExerciseDef {
  id: string;
  kind: ExerciseKind;
  nameAr: string;
  nameEn: string;
  /** Target muscles, Arabic, «·» separated as in the PDF. */
  muscles: string;
  benefit: string;
  steps: readonly [string, string, string];
  /** «انتبهي» warning. */
  caution: string;
  /** Id of the alternative exercise when the machine is busy. */
  alternativeId?: string;
  /** Short note printed under the alternative in the PDF. */
  alternativeNote?: string;
  /** Extra swap options (after `alternativeId`), so every exercise has 2+ ways out. */
  moreAlternativeIds?: readonly string[];
  /** Starting weight as printed (display) + numeric lower bound for prefill. */
  startDisplay?: string;
  startKg?: number;
  /** Week 4 / 8 / 12 targets as printed. */
  targets?: { w4: string; w8: string; w12: string };
  /** Increase step in kg. */
  stepKg: number;
  /** Big/compound lift → longer rest (90–120 s), else 60–90 s. */
  compound: boolean;
  illustration: IllustrationKey;
  /** Extra rep note, e.g. «لكل جهة». */
  repsNote?: string;
  /**
   * true when some text was not in the PDFs (drafted by the coach for
   * alternatives / abs). Listed in docs/02-content-decisions.md.
   */
  addedContent?: boolean;
}

export type DayId = 'A' | 'B' | 'C' | 'D';

export interface TemplateExercise {
  exerciseId: string;
  sets: number;
  reps: RepRange;
}

export interface DayTemplate {
  id: DayId;
  /** «يوم التمرين الأول» … — the day is a place in the sequence, not a weekday. */
  ordinalAr: string;
  nameAr: string;
  focusAr: string;
  exercises: readonly TemplateExercise[];
  /** Cardio after the session (A–C). */
  postCardio?: { nameAr: string; nameEn?: string; minutes: string; noteAr: string; illustration: IllustrationKey };
}

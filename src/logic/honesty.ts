import { HONESTY_EXTRA_THRESHOLD, fmtKg } from './progression';

/**
 * «اختبار كل أسبوعين» (gym file p.2 rule 4).
 * Weeks 4, 6, 8, 10, 12 (not week 2: still learning, phase 1 wants 3–4 in reserve).
 * One safe machine per test week, rotating; never leg press / hip thrust / shoulder press.
 */
export const HONESTY_WEEKS = [4, 6, 8, 10, 12] as const;
export const HONESTY_ROTATION = ['chest-press', 'lat-pulldown', 'leg-curl'] as const;

export function honestyExerciseForWeek(week: number): string | null {
  const i = (HONESTY_WEEKS as readonly number[]).indexOf(week);
  if (i < 0) return null;
  return HONESTY_ROTATION[i % HONESTY_ROTATION.length] ?? null;
}

export interface HonestySlotInput {
  week: number;
  exerciseId: string;
  light: boolean;
  isAlternative: boolean;
  /** A test was already done this program week. */
  doneThisWeek: boolean;
}

export function isHonestySlot(i: HonestySlotInput): boolean {
  if (i.light || i.isAlternative || i.doneThisWeek) return false;
  return honestyExerciseForWeek(i.week) === i.exerciseId;
}

export interface HonestyResult {
  extra: number;
  heavier: boolean;
  suggestedKg: number;
  messageAr: string;
}

export function evaluateHonesty(reps: number, topOfRange: number, weightKg: number, stepKg: number): HonestyResult {
  const extra = Math.max(0, reps - topOfRange);
  if (extra > HONESTY_EXTRA_THRESHOLD) {
    const s = weightKg + stepKg;
    return {
      extra,
      heavier: true,
      suggestedKg: s,
      messageAr: `سويتي ${extra} تكرارات زيادة! المبتدئة عادة تختار أخف من قدرتها — الحصة الجاية جربي ${fmtKg(s)} كجم.`,
    };
  }
  return {
    extra,
    heavier: false,
    suggestedKg: weightKg,
    messageAr: 'وزنك مضبوط تمام. كمّلي بنفس الطريقة.',
  };
}

export const HONESTY_INTRO =
  'اختبار صغير: في هالجولة الأخيرة كمّلي لين ما تقدرين تسوين تكرار واحد صح. وقفي لو الحركة بدت تخرب.';

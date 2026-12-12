import type { PilatesClass } from '../db/schema';
import { addDays } from './dates';

export const KIND_AR: Record<PilatesClass['kind'], string> = { reformer: 'فورمر', mat: 'مات' };
export const FEEL_AR: Record<NonNullable<PilatesClass['feel']>, string> = { easy: 'سهل', medium: 'متوسط', hard: 'تعبني' };

/**
 * A gentle heads-up the day after (or the same day as) a hard or sore pilates class.
 * It only suggests; nothing is blocked and the program order never changes.
 */
export function pilatesTip(classes: readonly PilatesClass[], today: string): string | null {
  const recent = classes.filter((c) => c.date === today || c.date === addDays(today, -1));
  const heavy = recent.find((c) => c.feel === 'hard' || c.sore);
  if (!heavy) return null;
  const when = heavy.date === today ? 'اليوم' : 'أمس';
  return `كلاس ${KIND_AR[heavy.kind]} ${when} كان قوي عليك — لو حسيتي بشد بجلسة النادي، خففي الأوزان شوي أو أطيلي الإحماء.`;
}

/** Classes in the 7 days up to and including `today`. */
export function classesThisWeek(classes: readonly PilatesClass[], today: string): PilatesClass[] {
  const from = addDays(today, -6);
  return classes.filter((c) => c.date >= from && c.date <= today);
}

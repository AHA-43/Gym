import { DAYS, SATURDAY_ARMS, SATURDAY_ARMS_FROM_WEEK, dayIdForWeekday } from '../data/days';
import { LIGHT_WEEK, PHASES, PROGRAM_WEEKS, type Phase } from '../data/program';
import type { DayId, RepRange, TemplateExercise } from '../data/types';
import { addDays, daysBetween, weekdayOf, type ISODate } from './dates';

export type ProgramStatus =
  | { kind: 'not-started'; daysUntil: number }
  | { kind: 'active'; week: number; phase: Phase }
  | { kind: 'light-week'; week: typeof LIGHT_WEEK }
  | { kind: 'finished'; week: number };

/** Program week from the start date: day 0–6 → week 1, etc. */
export function programWeek(startDate: ISODate, today: ISODate): number {
  const d = daysBetween(startDate, today);
  if (d < 0) return 0;
  return Math.floor(d / 7) + 1;
}

export function phaseForWeek(week: number): Phase | null {
  return PHASES.find((p) => week >= p.weeks[0] && week <= p.weeks[1]) ?? null;
}

export function programStatus(startDate: ISODate, today: ISODate): ProgramStatus {
  const d = daysBetween(startDate, today);
  if (d < 0) return { kind: 'not-started', daysUntil: -d };
  const week = programWeek(startDate, today);
  if (week <= PROGRAM_WEEKS) {
    const phase = phaseForWeek(week);
    if (phase) return { kind: 'active', week, phase };
  }
  if (week === LIGHT_WEEK) return { kind: 'light-week', week: LIGHT_WEEK };
  return { kind: 'finished', week };
}

/** «الأسبوع 3 من 12 — التأسيس». */
export function weekLabelAr(status: ProgramStatus): string {
  switch (status.kind) {
    case 'not-started':
      return status.daysUntil === 1 ? 'البرنامج يبدأ بكرة' : `البرنامج يبدأ بعد ${status.daysUntil} أيام`;
    case 'active':
      return `الأسبوع ${status.week} من ${PROGRAM_WEEKS} — ${status.phase.nameAr}`;
    case 'light-week':
      return `الأسبوع ${LIGHT_WEEK} — أسبوع خفيف`;
    case 'finished':
      return 'خلصتي البرنامج';
  }
}

export function dayIdForDate(date: ISODate): DayId | null {
  return dayIdForWeekday(weekdayOf(date));
}

/** Effort target shown as a hint. */
export type EffortHint = '3-4' | '2-3' | '1-2';

export interface Prescription {
  sets: number;
  reps: RepRange;
  effort: EffortHint;
  /** Weeks 9–12, first exercise: heavier, 8–10 reps. */
  heavy: boolean;
}

export interface PrescribeOptions {
  /** «يوم خفيف»: one set fewer (min 1). */
  light?: boolean;
}

/**
 * Sets × reps for an exercise slot in a given program week.
 * - Weeks 1–2: 2 sets × 12–15 (abduction keeps its 15–20), easy (3–4 left).
 * - Weeks 3–4: 3 sets for the first two exercises, 2 for the rest.
 * - Weeks 5–12: full template; weeks 9–12 first exercise = 8–10 heavier.
 * - Week 13 (light): about one third fewer sets.
 * Abs/arms on Saturday (non-strength-day templates) follow the same week rules
 * except the weeks 9–12 heavy first exercise.
 */
export function prescribe(
  t: TemplateExercise,
  position: number,
  week: number,
  opts: PrescribeOptions = {},
  isStrengthDay = true,
): Prescription {
  let sets = t.sets;
  let reps: RepRange = t.reps;
  let effort: EffortHint = '1-2';
  let heavy = false;
  const w = Math.max(1, week);

  if (w <= 2) {
    sets = Math.min(2, t.sets);
    reps = t.reps[0] >= 12 ? t.reps : [12, 15];
    effort = '3-4';
  } else if (w <= 4) {
    sets = position < 2 ? t.sets : Math.min(2, t.sets);
    effort = '2-3';
  } else if (w <= PROGRAM_WEEKS) {
    if (w >= 9 && position === 0 && isStrengthDay) {
      reps = [8, 10];
      heavy = true;
    }
  } else {
    // Week 13+ (light week): ~⅓ fewer sets.
    sets = Math.max(1, Math.round((t.sets * 2) / 3));
    effort = '2-3';
  }

  if (opts.light) sets = Math.max(1, sets - 1);
  return { sets, reps, effort, heavy };
}

export const EFFORT_HINT_AR: Record<EffortHint, string> = {
  '3-4': 'سهل — تحسين إنك تقدرين 3–4 زيادة',
  '2-3': 'متوسط — تقدرين 2–3 زيادة',
  '1-2': 'آخر تكرار صعب — باقي 1–2 بس',
};

export interface PlannedSlot {
  exerciseId: string;
  position: number;
  prescription: Prescription;
}

export type PlannedBlock =
  | { type: 'lift'; label: 'main' | 'arms' | 'abs'; slots: PlannedSlot[] }
  | { type: 'cardio'; label: 'post' | 'main' };

export interface PlanOptions extends PrescribeOptions {
  /** Saturday optional arm work (only from week 9). */
  saturdayArms?: boolean;
}

/** The blocks of a session for a day/week. */
export function planSession(dayId: DayId, week: number, opts: PlanOptions = {}): PlannedBlock[] {
  const day = DAYS[dayId];
  if (dayId === 'D') {
    const blocks: PlannedBlock[] = [];
    if (opts.saturdayArms && week >= SATURDAY_ARMS_FROM_WEEK && week <= PROGRAM_WEEKS) {
      blocks.push({
        type: 'lift',
        label: 'arms',
        slots: SATURDAY_ARMS.map((t, i) => ({
          exerciseId: t.exerciseId,
          position: i,
          prescription: prescribe(t, i, week, opts, false),
        })),
      });
    }
    blocks.push({ type: 'cardio', label: 'main' });
    blocks.push({
      type: 'lift',
      label: 'abs',
      // Abs are always 2 rounds per the PDF; light day → 1.
      slots: day.exercises.map((t, i) => ({
        exerciseId: t.exerciseId,
        position: i,
        prescription: { sets: opts.light ? 1 : t.sets, reps: t.reps, effort: '2-3', heavy: false },
      })),
    });
    return blocks;
  }
  return [
    {
      type: 'lift',
      label: 'main',
      slots: day.exercises.map((t, i) => ({
        exerciseId: t.exerciseId,
        position: i,
        prescription: prescribe(t, i, week, opts),
      })),
    },
    { type: 'cardio', label: 'post' },
  ];
}

export interface CardioPlan {
  minutes: number;
  /** Display, e.g. «30» or «40–45». */
  minutesAr: string;
  intervalsAllowed: boolean;
  title: string;
}

/** Saturday cardio by week (gym file p.22, home file p.6). */
export function saturdayCardio(week: number): CardioPlan {
  if (week <= 4) return { minutes: 30, minutesAr: '30', intervalsAllowed: false, title: '30 دقيقة متوسطة' };
  if (week <= 8) return { minutes: 40, minutesAr: '40', intervalsAllowed: true, title: '40 دقيقة، أو متقطع' };
  if (week <= PROGRAM_WEEKS) return { minutes: 45, minutesAr: '45', intervalsAllowed: true, title: '45 دقيقة، أو متقطع' };
  return { minutes: 30, minutesAr: '30', intervalsAllowed: false, title: '30 دقيقة خفيفة' };
}

/** Daily steps goal: +1000/week from 3000 → 8000 by week 6; 8000 (stretch 10000) from week 9. */
export function stepsGoal(week: number, base = 3000): { goal: number; stretch?: number } {
  if (week >= 9) return { goal: 8000, stretch: 10000 };
  const w = Math.max(1, week);
  return { goal: Math.min(8000, base + 1000 * (w - 1)) };
}

/** Rest seconds default by exercise type; user settings may override. */
export function restSeconds(compound: boolean, prefs?: { compound: number; other: number }): number {
  if (prefs) return compound ? prefs.compound : prefs.other;
  return compound ? 120 : 90;
}

/** Warm-up sets on the first exercise: ½ × 10 and ¾ × 5 (rounded down to 2.5 kg, min 2.5). */
export function warmupSets(workingKg: number): { weight: number; reps: number }[] {
  const r = (x: number) => Math.max(2.5, Math.floor((x + 1e-9) / 2.5) * 2.5);
  if (workingKg <= 2.5) return [];
  return [
    { weight: r(workingKg / 2), reps: 10 },
    { weight: r(workingKg * 0.75), reps: 5 },
  ];
}

/** Next calendar day (after `from`) that has a planned session — for the «الجاية» line. */
export function nextTrainingDay(from: ISODate): { date: ISODate; dayId: DayId } | null {
  for (let i = 1; i <= 7; i++) {
    const d = addDays(from, i);
    const id = dayIdForDate(d);
    if (id) return { date: d, dayId: id };
  }
  return null;
}

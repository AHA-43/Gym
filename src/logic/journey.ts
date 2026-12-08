import { PROGRAM_WEEKS } from '../data/program';

/** Gym A/B/C + Saturday cardio. */
export const SESSIONS_PER_WEEK = 4;
export const TOTAL_SESSIONS = PROGRAM_WEEKS * SESSIONS_PER_WEEK;

export interface JourneyProgress {
  done: number;
  total: number;
  left: number;
  /** 0–100 */
  pct: number;
  /** Whole program weeks after the current one. */
  weeksLeft: number;
  /** Sessions still planned this week. */
  leftThisWeek: number;
  finished: boolean;
  /** One motivating line for the milestone reached. */
  line: string;
}

export function journeyProgress(input: { done: number; week: number; doneThisWeek: number }): JourneyProgress {
  const total = TOTAL_SESSIONS;
  const done = Math.max(0, input.done);
  const left = Math.max(0, total - done);
  const pct = Math.min(100, (done / total) * 100);
  const week = Math.min(Math.max(input.week, 1), PROGRAM_WEEKS);
  const weeksLeft = Math.max(0, PROGRAM_WEEKS - week);
  const leftThisWeek = Math.max(0, SESSIONS_PER_WEEK - input.doneThisWeek);
  const finished = left === 0;
  let line: string;
  if (finished) line = 'خلصتي الرحلة كاملة! أنتِ بطلة 🎉';
  else if (done <= 1) line = 'أول خطوة هي الأصعب، وسويتيها.';
  else if (pct < 25) line = 'بداية حلوة — كل حصة تبني العادة.';
  else if (pct < 50) line = 'قطعتي أكثر من ربع الرحلة!';
  else if (pct < 75) line = 'فوق النص! الباقي أخف من اللي مضى.';
  else line = 'آخر ربع — النهاية قريبة!';
  return { done, total, left, pct, weeksLeft, leftThisWeek, finished, line };
}

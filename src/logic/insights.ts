import { daysBetween, type ISODate } from './dates';

/** What the app knows about her, kept on the phone. */
export interface InsightInput {
  today: ISODate;
  /** Dates of finished gym sessions (any order). */
  doneDates: readonly ISODate[];
  /** Local hours at which she really trained (hand-ticked sessions have no real time, so they are left out). */
  trainedHours: readonly number[];
  /** Energy check-ins, newest first. */
  energies: readonly ('low' | 'ok' | 'high')[];
  /** Hour of her daily reminder, when one is on. */
  reminderHour?: number;
}

export interface Insight {
  id: 'comeback' | 'low-energy' | 'usual-time';
  title: string;
  body: string;
  /** Offered one-tap action. */
  action?: 'light';
}

/** She has to have trained at least this many times before we claim to know her usual time. */
export const MIN_FOR_USUAL_TIME = 5;

/** Start hour of the busiest 3-hour window and how many sessions fall in it. */
export function usualWindow(hours: readonly number[]): { start: number; share: number } | null {
  if (hours.length < MIN_FOR_USUAL_TIME) return null;
  let best = { start: 0, count: 0 };
  for (let s = 0; s < 24; s++) {
    const count = hours.filter((h) => (h - s + 24) % 24 < 3).length;
    if (count > best.count) best = { start: s, count };
  }
  return { start: best.start, share: best.count / hours.length };
}

/**
 * One gentle, honest observation from her own data (never blame, never a guess presented as a fact).
 * Order of importance: welcome back after a gap, low energy, her usual training time.
 */
export function pickInsight(i: InsightInput): Insight | null {
  const last = [...i.doneDates].sort().at(-1);
  const gap = last ? daysBetween(last, i.today) : 0;
  if (last && gap >= 5) {
    return {
      id: 'comeback',
      title: 'حمدلله على السلامة 💗',
      body: 'ما عليك، التمرين يكمل من وين وقفتي. لو تبين ترجعين بهدوء، جربي «يوم خفيف» أول مرة.',
      action: 'light',
    };
  }
  const recent = i.energies.slice(0, 3);
  if (recent.filter((e) => e === 'low').length >= 2) {
    return {
      id: 'low-energy',
      title: 'لاحظت إن طاقتك قليلة هالأيام',
      body: 'عادي جدًا. «يوم خفيف» يشيل جولة من كل تمرين وتبقين محافظة على عادتك.',
      action: 'light',
    };
  }
  const w = usualWindow(i.trainedHours);
  if (w && w.share >= 0.6) {
    const mid = (w.start + 1) % 24;
    const far = i.reminderHour === undefined || Math.abs(i.reminderHour - mid) > 2;
    if (far) {
      return {
        id: 'usual-time',
        title: 'غالبًا تتمرنين حوالي هالوقت',
        body: `أغلب تمارينك كانت بين ${w.start}:00 و${(w.start + 3) % 24}:00. لو تبين، خلي التذكير يجي قبلها بشوي.`,
      };
    }
  }
  return null;
}

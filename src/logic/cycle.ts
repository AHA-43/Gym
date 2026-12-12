import type { DuoName } from '../components/DuoIcon';
import { addDays, daysBetween, type ISODate } from './dates';

/**
 * Optional, private cycle awareness (on-device only, opt-in).
 * Predictions are approximate and shown as such. No medical advice:
 * messages restate the plan's own guidance (PDF «أيام الدورة» tip and weight rule 5)
 * plus gentle, general self-care.
 */

export interface Period {
  id: string;
  start: ISODate;
  end?: ISODate;
}

export type CyclePhase = 'period' | 'follicular' | 'ovulation' | 'luteal';

export const DEFAULT_CYCLE = 28;
export const DEFAULT_PERIOD = 5;
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

export function sortPeriods(ps: readonly Period[]): Period[] {
  return [...ps].sort((a, b) => a.start.localeCompare(b.start));
}

/** Average cycle length from the last 6 gaps between starts (21–40 days, default 28). */
export function avgCycleLength(ps: readonly Period[]): number {
  const s = sortPeriods(ps);
  const gaps: number[] = [];
  for (let i = 1; i < s.length; i++) gaps.push(daysBetween(s[i - 1]!.start, s[i]!.start));
  const ok = gaps.filter((g) => g >= 15 && g <= 60).slice(-6);
  return ok.length ? Math.round(clamp(avg(ok), 21, 40)) : DEFAULT_CYCLE;
}

/** Average period length from finished periods (2–8 days, default 5). */
export function avgPeriodLength(ps: readonly Period[]): number {
  const lens = ps
    .filter((p) => p.end)
    .map((p) => daysBetween(p.start, p.end!) + 1)
    .filter((n) => n >= 1 && n <= 12)
    .slice(-6);
  return lens.length ? Math.round(clamp(avg(lens), 2, 8)) : DEFAULT_PERIOD;
}

/** Spread (max − min) of the last 6 plausible cycle gaps; 0 with fewer than 2 gaps. */
export function cycleSpread(ps: readonly Period[]): number {
  const s = sortPeriods(ps);
  const gaps: number[] = [];
  for (let i = 1; i < s.length; i++) gaps.push(daysBetween(s[i - 1]!.start, s[i]!.start));
  const ok = gaps.filter((g) => g >= 15 && g <= 60).slice(-6);
  return ok.length >= 2 ? Math.max(...ok) - Math.min(...ok) : 0;
}

export interface CycleStatus {
  /** Day of the current cycle (1 = first period day), null if no data. */
  day: number | null;
  phase: CyclePhase | null;
  onPeriod: boolean;
  /** The logged period is still open (no end date). */
  openPeriod: Period | null;
  nextStart: ISODate | null;
  daysUntilNext: number | null;
  cycleLength: number;
  periodLength: number;
  /** Honest window around nextStart (more regular cycles → narrower, always ±1…±4 days). */
  nextRange: [ISODate, ISODate] | null;
  /** Days past the expected start with no new period logged (0 when on time). Neutral info only. */
  daysLate: number;
}

export function cycleStatus(ps: readonly Period[], today: ISODate): CycleStatus {
  const s = sortPeriods(ps).filter((p) => p.start <= today);
  const cycleLength = avgCycleLength(ps);
  const periodLength = avgPeriodLength(ps);
  const last = s.at(-1);
  if (!last) {
    return {
      day: null,
      phase: null,
      onPeriod: false,
      openPeriod: null,
      nextStart: null,
      daysUntilNext: null,
      cycleLength,
      periodLength,
      nextRange: null,
      daysLate: 0,
    };
  }
  const day = daysBetween(last.start, today) + 1;
  const open = !last.end && day <= 10 ? last : null;
  const onPeriod = last.end ? today <= last.end : day <= periodLength || !!open;
  let nextStart = addDays(last.start, cycleLength);
  while (nextStart <= today && !onPeriod) nextStart = addDays(nextStart, cycleLength);
  const ovulationDay = cycleLength - 14;
  const phase: CyclePhase = onPeriod ? 'period' : day < ovulationDay - 1 ? 'follicular' : day <= ovulationDay + 1 ? 'ovulation' : 'luteal';
  const half = clamp(Math.round(cycleSpread(ps) / 2), 1, 4);
  const expected = addDays(last.start, cycleLength);
  const daysLate = !onPeriod && today > expected ? daysBetween(expected, today) : 0;
  return {
    day,
    phase,
    onPeriod,
    openPeriod: open,
    nextStart,
    daysUntilNext: daysBetween(today, nextStart),
    cycleLength,
    periodLength,
    nextRange: [addDays(nextStart, -half), addDays(nextStart, half)],
    daysLate,
  };
}

export const PHASE_INFO: Record<CyclePhase, { name: string; emoji: string; icon: DuoName; train: string; care: string }> = {
  period: {
    name: 'أيام الدورة',
    emoji: '🌸',
    icon: 'flower',
    train: 'طبيعي تكون الطاقة أقل. خففي الأوزان أو اكتفي بالمشي، ولا تتوقفين بالكامل. وهالأيام نثبّت الوزن بدون زيادة.',
    care: 'اشربي موية كفاية، ونامي زين، وخلّي يومك ألطف شوي.',
  },
  follicular: {
    name: 'بعد الدورة',
    emoji: '🌷',
    icon: 'leaf',
    train: 'كثير من البنات يحسون بطاقة أحلى بعد الدورة. لو حاسة بقوة، هذا وقت حلو تحاولين فيه تزيدين.',
    care: 'استمتعي بالطاقة، وكمّلي على البروتين والموية.',
  },
  ovulation: {
    name: 'منتصف الدورة',
    emoji: '✨',
    icon: 'sparkle',
    train: 'اسمعي جسمك وركزي على الأداء الصحيح والحركة البطيئة.',
    care: 'إحماء زين قبل التمرين ما يضر أبدًا.',
  },
  luteal: {
    name: 'قبل الدورة',
    emoji: '🌙',
    icon: 'moonStars',
    train: 'ممكن تحسين بتعب أو انتفاخ أو جوع أكثر — عادي جدًا. سوّي اللي تقدرين عليه، و«يوم خفيف» موجود لك.',
    care: 'جهّزي سناك صحي، ونامي بدري إذا تقدرين.',
  },
};

export const CYCLE_DISCLAIMER = 'التوقعات تقريبية ومحفوظة في جوالك بس. لو عندك ألم قوي أو شي غير معتاد، راجعي الطبيبة.';

export const SYMPTOMS = ['تقلصات', 'تعب', 'انتفاخ', 'صداع', 'مزاج متقلب', 'جوع زيادة'] as const;

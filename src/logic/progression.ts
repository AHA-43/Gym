import type { RepRange } from '../data/types';
import { daysBetween, type ISODate } from './dates';

/** Answer to «كم تقدرين زيادة؟» — plain-language reps in reserve. */
export type Effort = '0' | '1-2' | '3+';

export interface SetPerf {
  weight: number;
  reps: number;
  effort?: Effort;
}

export interface SessionPerf {
  date: ISODate;
  /** Working sets only (no learning / warm-up sets). */
  sets: SetPerf[];
  repsRange: RepRange;
  plannedSets: number;
  /** Light day or a pain event → never triggers an increase or counts as a stall (PDF rule 5). */
  excluded?: boolean;
  /** Honesty test: reps done beyond the top of the range on the last set. */
  honestyExtra?: number;
}

export type SuggestionKind =
  | 'first-time'
  | 'increase'
  | 'reps-first'
  | 'hold'
  | 'hold-effort'
  | 'hold-light'
  | 'back'
  | 'deload'
  | 'honesty-up';

export interface Suggestion {
  kind: SuggestionKind;
  weight: number;
  targetReps: number;
  messageAr: string;
  /** Gentle note after 2 sessions without progress. */
  plateauNote?: string;
}

export interface SuggestInput {
  history: readonly SessionPerf[]; // oldest → newest
  stepKg: number;
  nextRange: RepRange;
  startKg?: number;
  /** Smallest jump the user's machine allows (from machine settings). */
  machineMinJumpKg?: number;
}

export const PLATEAU_NOTE = 'عادي يصير ثبات. راجعي نومك وأكلك هالأسبوع — العضل يتبني وقت النوم ومع البروتين.';
export const HONESTY_EXTRA_THRESHOLD = 4;
const STALL_SESSIONS_FOR_NOTE = 2;
const STALL_DAYS_FOR_DELOAD = 21;

export function topWeight(s: SessionPerf): number {
  return s.sets.reduce((m, x) => Math.max(m, x.weight), 0);
}

function repsAtTop(s: SessionPerf): number {
  const w = topWeight(s);
  return s.sets.filter((x) => x.weight === w).reduce((a, x) => a + x.reps, 0);
}

function minReps(s: SessionPerf): number {
  return s.sets.length ? Math.min(...s.sets.map((x) => x.reps)) : 0;
}

export function roundDown(x: number, to: number): number {
  return Math.floor((x + 1e-9) / to) * to;
}

/** Hit top of range on all planned sets. */
export function hitTop(s: SessionPerf): boolean {
  return s.sets.length >= s.plannedSets && s.sets.length > 0 && s.sets.every((x) => x.reps >= s.repsRange[1]);
}

/** Stall tracking over counting (non-excluded) sessions. */
export function stallInfo(counting: readonly SessionPerf[]): { stallCount: number; lastImprovement: ISODate | null } {
  let bestW = -1;
  let bestReps = -1;
  let stallCount = 0;
  let lastImprovement: ISODate | null = null;
  for (const s of counting) {
    if (!s.sets.length) continue;
    const w = topWeight(s);
    const r = repsAtTop(s);
    const improved = w > bestW || (w === bestW && r > bestReps);
    if (improved) {
      stallCount = 0;
      lastImprovement = s.date;
      if (w > bestW) {
        bestW = w;
        bestReps = r;
      } else bestReps = r;
    } else {
      stallCount++;
    }
  }
  return { stallCount, lastImprovement };
}

/**
 * Double progression (gym file p.2 rules 2, 3, 5, 6 + brief §3.3).
 * Suggestions are hints only; the UI never blocks an override.
 */
export function suggestNext(input: SuggestInput): Suggestion {
  const { history, stepKg, nextRange, startKg, machineMinJumpKg } = input;
  const withSets = history.filter((s) => s.sets.length > 0);
  const last = withSets.at(-1);

  if (!last) {
    return {
      kind: 'first-time',
      weight: startKg ?? 0,
      targetReps: 12,
      messageAr: 'أول مرة على الجهاز: جولة خفيفة جدًا × 15، وبعدها وزن تسوين فيه 12 وتحسين إنك تقدرين 3 زيادة.',
    };
  }

  const counting = withSets.filter((s) => !s.excluded);
  const L = counting.at(-1);

  if (!L) {
    return {
      kind: 'hold-light',
      weight: topWeight(last),
      targetReps: nextRange[0],
      messageAr: 'المرة اللي فاتت كانت يوم خفيف، نكمل بنفس الوزن.',
    };
  }

  const wL = topWeight(L);
  const lowTarget = (s: SessionPerf) => Math.min(nextRange[1], Math.max(nextRange[0], minReps(s) + 1));

  // If the most recent session was light/pain, keep the weight from the last normal session.
  if (last !== L && last.excluded) {
    return {
      kind: 'hold-light',
      weight: wL,
      targetReps: lowTarget(L),
      messageAr: 'المرة اللي فاتت كانت يوم خفيف، نرجع لوزنك العادي بدون زيادة.',
    };
  }

  // 1) Dropped below 8 reps right after an increase → go back.
  const prev = counting.at(-2);
  if (prev && topWeight(prev) < wL && minReps(L) < 8) {
    return {
      kind: 'back',
      weight: topWeight(prev),
      targetReps: nextRange[0],
      messageAr: `الوزن الجديد كان ثقيل شوي — ارجعي لـ ${fmtKg(topWeight(prev))} كجم وابني تكراراتك من جديد.`,
    };
  }

  // 2) Honesty test: more than 4 extra reps → heavier.
  if ((L.honestyExtra ?? 0) > HONESTY_EXTRA_THRESHOLD) {
    return {
      kind: 'honesty-up',
      weight: wL + stepKg,
      targetReps: nextRange[0],
      messageAr: `في الاختبار سويتي ${L.honestyExtra} تكرارات زيادة — أنتِ أقوى مما تتوقعين! جربي ${fmtKg(wL + stepKg)} كجم.`,
    };
  }

  // 3) Top of range on all sets.
  if (hitTop(L)) {
    const anyZero = L.sets.some((x) => x.effort === '0');
    if (anyZero) {
      return {
        kind: 'hold-effort',
        weight: wL,
        targetReps: nextRange[1],
        messageAr: 'وصلتي لأعلى عدد بس كان صعب جدًا — ثبّتي الوزن مرة ثانية، والزيادة لما يصير أسهل.',
      };
    }
    if (machineMinJumpKg && machineMinJumpKg > stepKg + 1e-9) {
      const allPlusTwo = L.sets.every((x) => x.reps >= L.repsRange[1] + 2);
      if (allPlusTwo) {
        return {
          kind: 'increase',
          weight: wL + machineMinJumpKg,
          targetReps: nextRange[0],
          messageAr: `ممتازة! جاهزة تزيدين — جربي ${fmtKg(wL + machineMinJumpKg)} كجم.`,
        };
      }
      return {
        kind: 'reps-first',
        weight: wL,
        targetReps: L.repsRange[1] + 2,
        messageAr: 'زيادة الجهاز كبيرة — زيدي تكرارين أول بنفس الوزن، وبعدها نزيد.',
      };
    }
    return {
      kind: 'increase',
      weight: wL + stepKg,
      targetReps: nextRange[0],
      messageAr: `ممتازة! كمّلتي أعلى عدد بكل الجولات — جربي ${fmtKg(wL + stepKg)} كجم.`,
    };
  }

  // 4) Hold; maybe plateau handling.
  const { stallCount, lastImprovement } = stallInfo(counting);
  const stalledDays = lastImprovement ? daysBetween(lastImprovement, L.date) : 0;
  if (stallCount >= 3 && stalledDays >= STALL_DAYS_FOR_DELOAD && wL > 2.5) {
    const w = Math.max(2.5, roundDown(wL * 0.9, 0.5));
    return {
      kind: 'deload',
      weight: w,
      targetReps: nextRange[0],
      messageAr: `ثابتة من 3 أسابيع — خففي الوزن 10% (${fmtKg(w)} كجم تقريبًا) وابني من جديد. هذا جزء طبيعي من التقدم.`,
    };
  }
  return {
    kind: 'hold',
    weight: wL,
    targetReps: lowTarget(L),
    messageAr: 'نفس الوزن، وحاولي تزيدين تكرار.',
    plateauNote: stallCount >= STALL_SESSIONS_FOR_NOTE ? PLATEAU_NOTE : undefined,
  };
}

/** Sanity check: a jump of more than 50% over the last weight asks to confirm. */
export function isBigJump(newKg: number, lastKg: number | undefined): boolean {
  return lastKg !== undefined && lastKg > 0 && newKg > lastKg * 1.5;
}

export function fmtKg(kg: number): string {
  return Number.isInteger(kg) ? String(kg) : String(Math.round(kg * 100) / 100);
}

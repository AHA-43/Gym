/** Weekly recap: celebrate what she did this week (never what she missed). */
import { addDays, type ISODate } from './dates';

export interface RecapInput {
  weekStart: ISODate; // Monday
  doneSessions: readonly { date: string; dayId: string; cardioMinutes: number }[];
  workSets: readonly { date: string; weight: number; reps: number; isPR?: boolean }[];
  habits: readonly { date: string; perfect: boolean; waterOk: boolean; steps: number }[];
}

export interface Recap {
  sessions: number;
  trainingDays: number; // distinct A/B/C/D done
  volumeKg: number;
  prs: number;
  cardioMinutes: number;
  perfectDays: number;
  waterDays: number;
  steps: number;
  headline: string;
  emoji: string;
}

export function weeklyRecap(i: RecapInput): Recap {
  const end = addDays(i.weekStart, 6);
  const inWeek = (d: string) => d >= i.weekStart && d <= end;
  const ss = i.doneSessions.filter((s) => inWeek(s.date));
  const sets = i.workSets.filter((s) => inWeek(s.date));
  const hs = i.habits.filter((h) => inWeek(h.date));
  const trainingDays = new Set(ss.map((s) => s.dayId)).size;
  const r = {
    sessions: ss.length,
    trainingDays,
    volumeKg: Math.round(sets.reduce((a, s) => a + s.weight * s.reps, 0)),
    prs: sets.filter((s) => s.isPR).length,
    cardioMinutes: ss.reduce((a, s) => a + s.cardioMinutes, 0),
    perfectDays: hs.filter((h) => h.perfect).length,
    waterDays: hs.filter((h) => h.waterOk).length,
    steps: hs.reduce((a, h) => a + h.steps, 0),
  };
  const [headline, emoji] =
    trainingDays >= 4
      ? ['أسبوع كامل! أنتِ رهيبة', '👑']
      : r.prs > 0
        ? ['قوتك تزيد — أرقام جديدة هالأسبوع', '🏆']
        : trainingDays >= 2
          ? ['أسبوع حلو، كل حصة تحسب', '💪']
          : trainingDays === 1
            ? ['بداية حلوة، الأسبوع الجاي نزيدها', '🌷']
            : ['أسبوع جديد = بداية جديدة', '🌸'];
  return { ...r, headline, emoji };
}

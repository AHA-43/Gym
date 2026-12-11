/**
 * Smart Readiness — a heuristic, NOT a measurement. It never outputs a precise score,
 * only a coarse level plus the plain reasons behind it. Missing data lowers confidence, never the level.
 */
export interface ReadinessInput {
  today: string;
  /** Habit logs, any order. */
  habits: { date: string; energy?: 'low' | 'ok' | 'high'; sleep?: boolean; symptoms?: string[] }[];
  /** Dates (YYYY-MM-DD) of finished sessions. */
  sessionDates: string[];
  /** Pain events in the last 7 days. */
  pain7: number;
}

export type ReadinessLevel = 'low' | 'normal' | 'good';
export interface Readiness {
  level: ReadinessLevel;
  reasons: string[];
  /** How much data this is based on. */
  confidence: 'low' | 'medium';
  suggestionAr: string;
}

const dayDiff = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

export function readiness(i: ReadinessInput): Readiness {
  const recent = i.habits.filter((h) => dayDiff(h.date, i.today) >= 0 && dayDiff(h.date, i.today) <= 2);
  const reasons: string[] = [];
  let minus = 0;
  let plus = 0;
  const lowEnergy = recent.filter((h) => h.energy === 'low').length;
  const highEnergy = recent.filter((h) => h.energy === 'high').length;
  const badSleep = recent.filter((h) => h.sleep === false).length;
  const goodSleep = recent.filter((h) => h.sleep === true).length;
  if (lowEnergy >= 1) {
    minus++;
    reasons.push('سجلتي طاقة منخفضة قريب');
  }
  if (badSleep >= 1) {
    minus++;
    reasons.push('نومك ما كان كافي');
  }
  if (i.pain7 >= 2) {
    minus += 2;
    reasons.push('سجلتي ألم أكثر من مرة هالأسبوع');
  }
  const last = [...i.sessionDates].sort().at(-1);
  const gap = last ? dayDiff(last, i.today) : null;
  const in3 = i.sessionDates.filter((d) => dayDiff(d, i.today) >= 0 && dayDiff(d, i.today) < 3).length;
  if (in3 >= 3) {
    minus++;
    reasons.push('ثلاث حصص بثلاث أيام');
  }
  if (gap !== null && gap >= 2 && highEnergy + goodSleep >= 1 && minus === 0) {
    plus++;
    reasons.push('ارتحتي كفاية وحالتك مريحة');
  }
  const level: ReadinessLevel = minus >= 2 ? 'low' : minus === 0 && plus > 0 ? 'good' : 'normal';
  const confidence = recent.length >= 2 ? 'medium' : 'low';
  const suggestionAr =
    level === 'low'
      ? 'ممكن حصة أخف اليوم (جولة أقل أو وزن مريح). القرار لك.'
      : level === 'good'
        ? 'جسمك مرتاح — كملي بالخطة العادية.'
        : 'كملي بالخطة وركّزي على الإحساس.';
  return { level, reasons, confidence, suggestionAr };
}

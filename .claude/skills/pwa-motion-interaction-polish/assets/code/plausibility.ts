/**
 * Forgiving inputs (Nielsen: error prevention + user control). We never block a number;
 * we notice the likely slip (a misplaced decimal, an odd jump) and offer a one-tap fix.
 */

export type Check =
  | { ok: true }
  | { ok: false; kind: 'typo'; suggested: number; messageAr: string }
  | { ok: false; kind: 'jump'; suggested?: undefined; messageAr: string };

const OK: Check = { ok: true };

const round = (n: number) => Math.round(n * 100) / 100;
const nice = (n: number) => (Number.isInteger(n) ? String(n) : String(round(n)));

/** Lifting weight: a ×10 / ÷10 slip becomes a suggestion, a >50% jump asks to confirm. */
export function checkWeight(newKg: number, lastKg: number | undefined): Check {
  if (lastKg === undefined || lastKg <= 0 || newKg <= 0) return OK;
  const ratio = newKg / lastKg;
  if (ratio >= 8 && ratio <= 12.5) {
    const s = round(newKg / 10);
    return { ok: false, kind: 'typo', suggested: s, messageAr: `المرة اللي فاتت كانت ${nice(lastKg)} كجم — تقصدين ${nice(s)}؟` };
  }
  if (ratio <= 0.125 && ratio >= 0.08) {
    const s = round(newKg * 10);
    return { ok: false, kind: 'typo', suggested: s, messageAr: `المرة اللي فاتت كانت ${nice(lastKg)} كجم — تقصدين ${nice(s)}؟` };
  }
  if (ratio > 1.5) {
    return { ok: false, kind: 'jump', messageAr: `قفزة كبيرة: من ${nice(lastKg)} إلى ${nice(newKg)} كجم. متأكدة؟` };
  }
  return OK;
}

export type BodyMetric = 'waist' | 'arm' | 'hips' | 'weight' | 'fat' | 'muscle' | 'visceral';

/** Largest change between two measurements that is still believable. */
const MAX_CHANGE: Record<BodyMetric, { abs: number; label: string }> = {
  waist: { abs: 8, label: 'الخصر' },
  arm: { abs: 4, label: 'الذراع' },
  hips: { abs: 8, label: 'الأرداف' },
  weight: { abs: 5, label: 'الوزن' },
  fat: { abs: 5, label: 'نسبة الدهون' },
  muscle: { abs: 3, label: 'العضلات' },
  visceral: { abs: 3, label: 'الدهون الحشوية' },
};

/** Body measurements: an unusually large change since last time gets a gentle double-check. */
export function checkBodyChange(metric: BodyMetric, value: number, last: number | undefined): Check {
  if (last === undefined || last <= 0) return OK;
  const m = MAX_CHANGE[metric];
  if (Math.abs(value - last) <= m.abs) return OK;
  return { ok: false, kind: 'jump', messageAr: `${m.label}: من ${nice(last)} إلى ${nice(value)} — فرق كبير عن آخر مرة. تأكدي من الرقم.` };
}

/** Reps: values far above anything on the program are probably a typo (e.g. 100 instead of 10). */
export function checkReps(reps: number, targetMax: number): Check {
  if (reps > Math.max(30, targetMax * 2)) {
    const s = Math.round(reps / 10);
    if (s >= 1) return { ok: false, kind: 'typo', suggested: s, messageAr: `${nice(reps)} تكرار؟ تقصدين ${nice(s)}؟` };
  }
  return OK;
}

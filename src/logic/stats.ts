/** Personal records + strength-change messages (motivation: show strength going up). */

export interface LoggedSet {
  exerciseId: string;
  weight: number;
  reps: number;
  date: string;
}

/** PR = heavier than ever, or same top weight with more reps than ever at that weight. */
export function isPersonalRecord(prev: readonly LoggedSet[], set: { weight: number; reps: number }): boolean {
  if (prev.length === 0 || set.reps <= 0) return false;
  const maxW = Math.max(...prev.map((s) => s.weight));
  if (set.weight > maxW) return true;
  if (set.weight === maxW) {
    const bestReps = Math.max(...prev.filter((s) => s.weight === maxW).map((s) => s.reps));
    return set.reps > bestReps;
  }
  return false;
}

export const STRENGTH_GROUPS: readonly { labelAr: string; ids: readonly string[] }[] = [
  { labelAr: 'الأرداف', ids: ['hip-thrust', 'leg-press', 'hip-abduction'] },
  { labelAr: 'السحب', ids: ['lat-pulldown', 'seated-cable-row', 'close-grip-pulldown'] },
  { labelAr: 'الدفع', ids: ['chest-press', 'shoulder-press'] },
  { labelAr: 'الذراع', ids: ['triceps-pushdown', 'biceps-curl', 'lateral-raise'] },
  { labelAr: 'خلفية الفخذ', ids: ['leg-curl'] },
];

/** Best (max) weight per date for one exercise, oldest → newest. */
export function bestByDate(sets: readonly LoggedSet[]): { date: string; weight: number; reps: number }[] {
  const m = new Map<string, { weight: number; reps: number }>();
  for (const s of sets) {
    const cur = m.get(s.date);
    if (!cur || s.weight > cur.weight || (s.weight === cur.weight && s.reps > cur.reps)) {
      m.set(s.date, { weight: s.weight, reps: s.reps });
    }
  }
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, v]) => ({ date, ...v }));
}

export function percentChange(first: number, latest: number): number {
  if (first <= 0) return 0;
  return Math.round(((latest - first) / first) * 100);
}

/** «قوتك في السحب زادت 25%» — the biggest gain per group (≥ 5%), best first. */
export function strengthMessages(sets: readonly LoggedSet[]): { labelAr: string; pct: number; textAr: string }[] {
  const out: { labelAr: string; pct: number; textAr: string }[] = [];
  for (const g of STRENGTH_GROUPS) {
    let best = 0;
    for (const id of g.ids) {
      const series = bestByDate(sets.filter((s) => s.exerciseId === id));
      if (series.length < 2) continue;
      const first = series[0]!.weight;
      const latest = series[series.length - 1]!.weight;
      best = Math.max(best, percentChange(first, latest));
    }
    if (best >= 5) out.push({ labelAr: g.labelAr, pct: best, textAr: `قوتك في ${g.labelAr} زادت ${best}%` });
  }
  return out.sort((a, b) => b.pct - a.pct);
}

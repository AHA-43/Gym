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

/** Tiny seeded PRNG (mulberry32) so permutation tests are reproducible. */
export function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Permutation p-value for a statistic that may include a SEARCH (e.g. best split):
 * `stat(scores)` is recomputed on shuffled scores; p = (1 + #{perm ≥ observed}) / (1 + perms).
 */
export function permutationP(
  scores: readonly number[],
  stat: (scores: readonly number[]) => number,
  observed: number,
  perms = 400,
  seed = 7,
): number {
  const rnd = seededRng(seed);
  const arr = [...scores];
  let ge = 0;
  for (let k = 0; k < perms; k++) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [arr[i], arr[j]] = [arr[j]!, arr[i]!];
    }
    if (stat(arr) >= observed - 1e-12) ge++;
  }
  return (1 + ge) / (1 + perms);
}

/** Benjamini–Hochberg: which of the p-values stay significant at false-discovery rate q. */
export function benjaminiHochberg(ps: readonly number[], q = 0.05): boolean[] {
  const idx = ps.map((p, i) => ({ p, i })).sort((a, b) => a.p - b.p);
  let cut = -1;
  idx.forEach((x, k) => {
    if (x.p <= ((k + 1) / ps.length) * q) cut = k;
  });
  const keep = new Array<boolean>(ps.length).fill(false);
  for (let k = 0; k <= cut; k++) keep[idx[k]!.i] = true;
  return keep;
}

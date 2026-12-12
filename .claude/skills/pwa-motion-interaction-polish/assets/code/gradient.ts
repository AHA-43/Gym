/** Goal-gradient: effort rises as the goal gets closer, so always show the nearest one. */

export interface MilestoneLike<A> {
  a: A;
  unlocked: boolean;
  current: number;
  target: number;
}

export interface Nearest<A> {
  a: A;
  current: number;
  target: number;
  remaining: number;
  pct: number;
}

/** The locked milestone that is closest to done (ties → fewest remaining). Null when all are unlocked. */
export function nearestMilestone<A>(list: readonly MilestoneLike<A>[]): Nearest<A> | null {
  const open = list.filter((x) => !x.unlocked && x.target > 0);
  if (open.length === 0) return null;
  const best = open.reduce((p, c) => {
    const pp = p.current / p.target;
    const cp = c.current / c.target;
    if (cp !== pp) return cp > pp ? c : p;
    return c.target - c.current < p.target - p.current ? c : p;
  });
  return {
    a: best.a,
    current: best.current,
    target: best.target,
    remaining: best.target - best.current,
    pct: Math.round((best.current / best.target) * 100),
  };
}

/** «باقي …» wording for N remaining of something countable. */
export function remainingAr(remaining: number, noun: { one: string; two: string; few: string; many: string }): string {
  if (remaining <= 0) return '';
  if (remaining === 1) return `باقي ${noun.one}`;
  if (remaining === 2) return `باقي ${noun.two}`;
  return `باقي ${remaining} ${remaining <= 10 ? noun.few : noun.many}`;
}

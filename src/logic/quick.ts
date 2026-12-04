/** Quick-pick values shown under a stepper (recognition over recall; long-press or the ⋯ button). */

export function quickWeights(current: number, last: number | undefined, step: number): number[] {
  const set = new Set<number>();
  const add = (n: number) => {
    const v = Math.round(n * 100) / 100;
    if (v >= 0 && v <= 400 && v !== current) set.add(v);
  };
  if (last !== undefined) {
    add(last);
    add(last + step);
    add(last + 2 * step);
    add(last - step);
  }
  add(current - 10);
  add(current - 5);
  add(current + 5);
  add(current + 10);
  return [...set].slice(0, 6).sort((a, b) => a - b);
}

export function quickReps(current: number, target: readonly [number, number]): number[] {
  const set = new Set<number>([target[0], Math.round((target[0] + target[1]) / 2), target[1], target[1] + 2]);
  return [...set].filter((n) => n !== current && n > 0).sort((a, b) => a - b);
}

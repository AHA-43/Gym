/** Launch timeline (ms). Full intro ≤ 1700 ms; see SplashIntro. */
export const T = { tile: 400, beats: 900, star: 1200, word: 1500, total: 1700 } as const;
export const STAGGER_MS = 70;
export const LAUNCH_KEY = 'khotati-boot';

export function shouldPlay(seen: boolean): boolean {
  return !seen;
}

/** Delay for the n-th Home element in the staggered entrance. */
export function staggerDelay(index: number): number {
  return Math.max(0, Math.min(index, 8)) * STAGGER_MS;
}

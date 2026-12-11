/** Launch timeline (ms). Full intro ≤ 850 ms; see SplashIntro. */
export const T = { tile: 200, beats: 450, star: 600, word: 750, total: 850 } as const;
export const STAGGER_MS = 70;
export const LAUNCH_KEY = 'khotati-boot';

export function shouldPlay(seen: boolean): boolean {
  return !seen;
}

/** Delay for the n-th Home element in the staggered entrance. */
export function staggerDelay(index: number): number {
  return Math.max(0, Math.min(index, 8)) * STAGGER_MS;
}

/** Pure helpers behind the motion system (kept free of React/DOM so they are unit-tested). */

export type NavDirection = 'forward' | 'back' | 'tab' | 'modal' | 'none';

const TAB_ROOTS = ['/', '/train', '/progress', '/habits', '/more'];
const SESSIONS = ['/workout', '/cardio', '/home-workout', '/summary'];

const depth = (p: string) => p.split('/').filter(Boolean).length;
const isSession = (p: string) => SESSIONS.some((s) => p === s || p.startsWith(`${s}/`));

/**
 * Which transition a navigation should play.
 *  - tab:     sibling roots in the tab bar → calm cross-fade, content rises in a cascade
 *  - forward: drilling deeper (list → detail) → slides in from the reading direction
 *  - back:    coming up a level → slides back the other way
 *  - modal:   entering a full-screen session → rises from below
 */
export function navDirection(from: string, to: string, popped = false): NavDirection {
  if (from === to) return 'none';
  if (popped) return 'none'; // the browser/iOS already animates swipe-back; don't double it
  if (isSession(to) && !isSession(from)) return 'modal';
  if (isSession(from)) return 'tab'; // leaving a session, or moving between session screens
  if (TAB_ROOTS.includes(from) && TAB_ROOTS.includes(to)) return 'tab';
  const a = depth(from);
  const b = depth(to);
  if (b > a) return 'forward';
  if (b < a) return 'back';
  return 'tab';
}

/** Ease-out-expo: fast start, long soft landing (used for count-ups). */
export function easeOutExpo(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

/** Value shown `elapsed` ms into a count-up from `from` to `to` over `duration` ms. */
export function countValue(from: number, to: number, elapsed: number, duration: number): number {
  if (duration <= 0 || elapsed >= duration) return to;
  return from + (to - from) * easeOutExpo(elapsed / duration);
}

/** Cascade delay for the i-th element: capped so long lists never feel slow. */
export function staggerDelay(i: number, step = 45, max = 8): number {
  return Math.min(Math.max(0, i), max) * step;
}

import { useLayoutEffect, useRef } from 'react';
import { prefersReducedMotion } from './useMotion';

/**
 * FLIP list animation: when children change order, each one glides from its old
 * position to its new one instead of jumping. Children need a stable `data-flip` key.
 */
export function useFlip<T extends HTMLElement>(deps: readonly unknown[]) {
  const ref = useRef<T>(null);
  const prev = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const next = new Map<string, number>();
    const items = [...el.querySelectorAll<HTMLElement>('[data-flip]')];
    for (const it of items) next.set(it.dataset.flip!, it.getBoundingClientRect().top);
    if (!prefersReducedMotion()) {
      for (const it of items) {
        const before = prev.current.get(it.dataset.flip!);
        const after = next.get(it.dataset.flip!)!;
        if (before === undefined || Math.abs(before - after) < 1 || typeof it.animate !== 'function') continue;
        it.animate([{ transform: `translateY(${before - after}px)` }, { transform: 'none' }], {
          duration: 320,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        });
      }
    }
    prev.current = next;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

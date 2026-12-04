import { useEffect, useRef, useState } from 'react';
import { countValue } from '../logic/motion';

export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/**
 * Animates a number from its previous value to `target` (ease-out-expo).
 * Skipped entirely for reduced motion: the final value renders at once.
 */
export function useCountUp(target: number, duration = 900, from = 0): number {
  const [v, setV] = useState(() => (prefersReducedMotion() ? target : from));
  const last = useRef(prefersReducedMotion() ? target : from);
  useEffect(() => {
    if (prefersReducedMotion() || last.current === target) {
      last.current = target;
      setV(target);
      return;
    }
    const start = last.current;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const next = countValue(start, target, now - t0, duration);
      last.current = next;
      setV(next);
      if (now - t0 < duration) raf = requestAnimationFrame(tick);
      else last.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return v;
}

/** Marks an element once it has scrolled into view (one-shot), for reveal-on-scroll. */
export function useInView<T extends Element>(): [React.RefObject<T>, boolean] {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(() => prefersReducedMotion() || typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (seen) return;
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  return [ref, seen];
}

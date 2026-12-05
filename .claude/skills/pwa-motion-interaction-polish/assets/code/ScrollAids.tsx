import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../hooks/useMotion';
import { Icon } from './Icon';

/** Thin progress bar (only on long pages) + an animated back-to-top button. */
export function ScrollAids() {
  const bar = useRef<HTMLDivElement>(null);
  const [showTop, setShowTop] = useState(false);
  const [long, setLong] = useState(false);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const y = window.scrollY;
      setLong(max > window.innerHeight);
      bar.current?.style.setProperty('--p', String(max > 0 ? Math.min(1, y / max) : 0));
      setShowTop(y > 700);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onScroll) : null;
    ro?.observe(document.body);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      ro?.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      {long && <div ref={bar} className="scroll-bar" aria-hidden="true" />}
      <button
        type="button"
        tabIndex={showTop ? 0 : -1}
        aria-hidden={!showTop}
        aria-label="ارجعي لفوق"
        onClick={() => window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })}
        className={`to-top pressable inline-flex h-12 w-12 items-center justify-center rounded-full bg-surface text-pink-ink shadow-lift${showTop ? ' is-on' : ''}`}
      >
        <Icon name="up" size={24} />
      </button>
    </>
  );
}

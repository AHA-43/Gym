import { useEffect, useState } from 'react';
import { LAUNCH_KEY, shouldPlay, T } from '../lib/launch';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Animated launch: tile pops in → heart beats twice while the weight lifts →
 *  star twinkles → «خطتي» reveals right-to-left as one unit → icon shrinks up,
 *  background dissolves into Home whose items stagger in. Transform/opacity only. */
export function SplashIntro() {
  const [on, setOn] = useState(() => {
    try {
      return shouldPlay(!!sessionStorage.getItem(LAUNCH_KEY));
    } catch {
      return true;
    }
  });
  const [out, setOut] = useState(false);
  const soft = on && reduced();

  useEffect(() => {
    document.getElementById('boot')?.remove();
    if (!on) return;
    try {
      sessionStorage.setItem(LAUNCH_KEY, '1');
    } catch {
      /* storage blocked */
    }
    document.documentElement.dataset.launch = 'in';
    const exit = window.setTimeout(() => setOut(true), soft ? 350 : T.word);
    const end = window.setTimeout(() => setOn(false), soft ? 600 : T.total + 80);
    const clear = window.setTimeout(() => delete document.documentElement.dataset.launch, (soft ? 600 : T.total) + 900);
    return () => {
      [exit, end, clear].forEach(clearTimeout);
    };
  }, [on, soft]);

  if (!on) return null;
  const skip = () => setOut(true);
  return (
    <div
      className={`splash-intro${out ? ' is-out' : ''}${soft ? ' is-soft' : ''}`}
      aria-hidden="true"
      data-testid="splash-intro"
      onPointerDown={() => {
        skip();
        window.setTimeout(() => setOn(false), 260);
      }}
    >
      <div className="si-stack">
        <div className="si-tile">
          <span className="si-grad" />
          <svg viewBox="0 0 64 64" width="76" height="76" className="si-art">
            <g className="si-heart">
              <path
                d="M32 52C14 40 10 29 10 22.5 10 16 15 12 20.5 12c4.5 0 8 2.6 11.5 7 3.5-4.4 7-7 11.5-7C49 12 54 16 54 22.5 54 29 50 40 32 52Z"
                fill="#fff"
              />
            </g>
            <g className="si-weight" stroke="#2E3A59" strokeWidth="4.5" strokeLinecap="round">
              <path d="M16 30h32" />
              <path d="M19 23v14M45 23v14" strokeWidth="5.5" />
              <path d="M12.5 27v6M51.5 27v6" strokeWidth="4" />
            </g>
            <g className="si-star">
              <path d="M50 6l1.6 3.4L55 11l-3.4 1.6L50 16l-1.6-3.4L45 11l3.4-1.6Z" fill="#FFE8A3" />
            </g>
            <g fill="#FFE8A3">
              <circle className="si-sp si-sp1" cx="57" cy="5" r="1.2" />
              <circle className="si-sp si-sp2" cx="42" cy="5" r="1" />
              <circle className="si-sp si-sp3" cx="58" cy="17" r="0.9" />
            </g>
          </svg>
        </div>
        <div className="si-word">خطتي</div>
      </div>
    </div>
  );
}

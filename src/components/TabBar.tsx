import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Icon, type IconName } from './Icon';
import { ScrollAids } from './ScrollAids';
import { cx } from './ui';

const TABS: readonly { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/', label: 'اليوم', icon: 'home', end: true },
  { to: '/train', label: 'التمرين', icon: 'lift' },
  { to: '/progress', label: 'التقدم', icon: 'chart' },
  { to: '/habits', label: 'صحتي', icon: 'heart' },
  { to: '/more', label: 'المزيد', icon: 'more' },
];

/** Bottom tab bar (thumb zone). Icon + text label: never icon-only. */
export function TabBar() {
  const { pathname } = useLocation();
  const active = TABS.findIndex((t) => (t.end ? pathname === t.to : pathname.startsWith(t.to)));
  // The glide indicator stretches briefly while it travels, then settles.
  const prev = useRef(active);
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    if (prev.current === active) return;
    prev.current = active;
    setMoving(true);
    const id = window.setTimeout(() => setMoving(false), 340);
    return () => window.clearTimeout(id);
  }, [active]);
  return (
    <nav aria-label="التنقل الرئيسي" className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur">
      <ul className="tab-track mx-auto flex max-w-xl items-stretch justify-between pt-1">
        {active >= 0 && (
          <li aria-hidden="true" className={cx('tab-glide', moving && 'is-moving')} style={{ ['--tab-i' as string]: active }} />
        )}
        {TABS.map((t) => (
          <li key={t.to} className="flex-1">
            <NavLink
              to={t.to}
              end={t.end}
              className={({ isActive }) =>
                cx(
                  'pressable flex min-h-tap-lg flex-col items-center justify-center gap-0.5 rounded-lg text-caption font-semibold',
                  isActive ? 'text-pink-ink' : 'text-muted',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className="relative inline-flex h-8 w-12 items-center justify-center rounded-full">
                    <Icon name={t.icon} size={22} className={isActive ? 'tab-icon-bounce' : undefined} />
                  </span>
                  <span>{t.label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Screen({ children, title, className }: { children?: React.ReactNode; title?: string; className?: string }) {
  return (
    <main id="main" className={cx('anim-screen safe-top mx-auto w-full max-w-xl px-4 pb-32', className)}>
      {title && <h1 className="mb-4 mt-4 text-title">{title}</h1>}
      {children}
      <ScrollAids />
    </main>
  );
}

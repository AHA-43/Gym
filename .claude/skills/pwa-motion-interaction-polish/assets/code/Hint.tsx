import { useState } from 'react';
import { updateSettings } from '../db/repo';
import { useSettings } from '../hooks/useApp';
import { DuoIcon, type DuoName } from './DuoIcon';
import { cx } from './ui';

/** QA/test hook: `?hints=0` keeps coach-marks out of the way (kept for the tab session only). */
function hintsOff(): boolean {
  try {
    return sessionStorage.getItem('khotati-nohints') === '1';
  } catch {
    return false;
  }
}

/**
 * Just-in-time coach-mark: a small card shown once, right where the feature lives,
 * instead of explaining everything up front in a tour. Dismissal is remembered.
 */
export function Hint({
  id,
  icon = 'sparkle',
  title,
  children,
  className,
}: {
  id: string;
  icon?: DuoName;
  title?: string;
  children: string;
  className?: string;
}) {
  const settings = useSettings();
  const [leaving, setLeaving] = useState(false);
  if (!settings || !settings.onboarded || hintsOff()) return null;
  if ((settings.hintsSeen ?? []).includes(id)) return null;
  const close = () => {
    setLeaving(true);
    window.setTimeout(() => void updateSettings({ hintsSeen: [...(settings.hintsSeen ?? []), id] }), 180);
  };
  return (
    <aside
      aria-label="تلميح"
      className={cx('hint-card flex items-start gap-3 rounded-xl bg-blue-100 p-3 text-navy', leaving && 'is-leaving', className)}
    >
      <DuoIcon name={icon} tone="blue" size={28} className="mt-0.5 shrink-0 text-navy" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-bold">{title}</p>}
        <p>{children}</p>
      </div>
      <button type="button" onClick={close} className="pressable min-h-tap shrink-0 rounded-lg px-2 font-bold text-blue-ink">
        فهمت
      </button>
    </aside>
  );
}

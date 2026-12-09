import { useEffect, useState } from 'react';
import { DAYS } from '../data/days';
import type { DayId } from '../data/types';
import { BottomSheet } from './BottomSheet';
import { Button, cx } from './ui';

export type MarkWhen = 'today' | 'yesterday' | 'before';

/**
 * «رحتي النادي وما سجلتي؟» — count a session she did without the app. It simply becomes
 * her next session in order (first, second, …), so only the day she went is asked.
 */
export function MarkDaySheet({
  open,
  nextDay,
  onClose,
  onMark,
}: {
  open: boolean;
  nextDay: DayId;
  onClose: () => void;
  onMark: (when: MarkWhen) => void;
}) {
  const [when, setWhen] = useState<MarkWhen>('yesterday');
  useEffect(() => setWhen('yesterday'), [open]);
  const opts: { id: MarkWhen; label: string }[] = [
    { id: 'today', label: 'اليوم' },
    { id: 'yesterday', label: 'أمس' },
    { id: 'before', label: 'قبل أمس' },
  ];
  return (
    <BottomSheet open={open} onClose={onClose} title="رحتي النادي وما سجلتي؟">
      <p className="mb-3 text-muted">ولا يهمك لو ما سجلتي الأوزان، نحسبه وينحسب في رحلتك.</p>
      <p className="mb-3 rounded-lg bg-blue-100 p-3 font-semibold text-blue-ink">
        بنحسبه {DAYS[nextDay].ordinalAr} — {DAYS[nextDay].nameAr}
      </p>
      <p className="mb-2 font-semibold">متى رحتي؟</p>
      <div className="mb-4 grid grid-cols-3 gap-2" role="radiogroup" aria-label="متى رحتي؟">
        {opts.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={when === o.id}
            onClick={() => setWhen(o.id)}
            className={cx(
              'pressable flex min-h-tap items-center justify-center rounded-xl border-2 p-2 font-semibold',
              when === o.id ? 'border-pink-ink bg-pink-100' : 'border-line bg-surface',
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
      <Button size="lg" block icon="check" onClick={() => onMark(when)}>
        إي، سجّليه
      </Button>
    </BottomSheet>
  );
}

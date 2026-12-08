import { useEffect, useState } from 'react';
import { DAYS, WEEKDAYS_AR } from '../data/days';
import type { DayId } from '../data/types';
import { weekdayOf } from '../logic/dates';
import { BottomSheet } from './BottomSheet';
import { Button, cx } from './ui';

const IDS: DayId[] = ['A', 'B', 'C', 'D'];

/**
 * «رحتي النادي يوم X؟» — put a ✓ on a past day she trained without the app.
 * Also removes a ✓ that was put by hand.
 */
export function MarkDaySheet({
  date,
  existing,
  defaultDay,
  onClose,
  onMark,
  onRemove,
}: {
  date: string | null;
  /** True when the day already has a hand-made ✓. */
  existing: boolean;
  defaultDay: DayId;
  onClose: () => void;
  onMark: (dayId: DayId) => void;
  onRemove: () => void;
}) {
  const [pick, setPick] = useState<DayId>(defaultDay);
  useEffect(() => setPick(defaultDay), [defaultDay, date]);
  const weekday = date ? WEEKDAYS_AR[weekdayOf(date)] : '';
  return (
    <BottomSheet open={date !== null} onClose={onClose} title={existing ? `${weekday}: علامة ✓` : `رحتي النادي ${weekday}؟`}>
      {existing ? (
        <>
          <p className="mb-3 text-muted">حطيتي ✓ على هذا اليوم بدون تفاصيل الأوزان.</p>
          <Button variant="secondary" block onClick={onRemove}>
            شيلي العلامة
          </Button>
        </>
      ) : (
        <>
          <p className="mb-3 text-muted">ولا يهمك لو ما سجلتي الأوزان، نحط ✓ على اليوم بس وتنحسب في رحلتك.</p>
          <p className="mb-2 font-semibold">أي تمرين سويتي؟</p>
          <div className="mb-4 grid grid-cols-1 gap-2" role="radiogroup" aria-label="أي تمرين سويتي؟">
            {IDS.map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={pick === id}
                onClick={() => setPick(id)}
                className={cx(
                  'pressable flex min-h-tap items-center gap-3 rounded-xl border-2 p-3 text-start',
                  pick === id ? 'border-pink-ink bg-pink-100' : 'border-line bg-surface',
                )}
              >
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-ink">{id}</span>
                <span className="font-semibold">{DAYS[id].nameAr}</span>
              </button>
            ))}
          </div>
          <Button size="lg" block icon="check" onClick={() => onMark(pick)}>
            إي، سجّليه
          </Button>
        </>
      )}
    </BottomSheet>
  );
}

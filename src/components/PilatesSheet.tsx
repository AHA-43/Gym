import { useEffect, useState } from 'react';
import type { PilatesClass } from '../db/schema';
import { FEEL_AR, KIND_AR } from '../logic/pilates';
import { BottomSheet } from './BottomSheet';
import { Button, cx } from './ui';

export type PilatesWhen = 'today' | 'yesterday' | 'before';
export type PilatesInput = Pick<PilatesClass, 'kind' | 'minutes' | 'feel' | 'sore'> & { when: PilatesWhen };

const MINUTES = [30, 45, 55, 60] as const;

function Choice<T extends string | number>({
  label,
  options,
  value,
  onChange,
  fmt,
}: {
  label: string;
  options: readonly T[];
  value: T | undefined;
  onChange: (v: T | undefined) => void;
  fmt: (v: T) => string;
}) {
  return (
    <>
      <p className="mb-2 font-semibold">{label}</p>
      <div className="mb-4 flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button
            key={String(o)}
            type="button"
            role="radio"
            aria-checked={value === o}
            onClick={() => onChange(value === o ? undefined : o)}
            className={cx(
              'pressable flex min-h-tap min-w-[72px] flex-1 items-center justify-center rounded-xl border-2 px-3 font-semibold',
              value === o ? 'border-pink-ink bg-pink-100' : 'border-line bg-surface',
            )}
          >
            {fmt(o)}
          </button>
        ))}
      </div>
    </>
  );
}

/** «سوّيتي كلاس بيلاتيس؟» — type, plus optional length and how it felt. Everything after the type is skippable. */
export function PilatesSheet({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (c: PilatesInput) => void }) {
  const [when, setWhen] = useState<PilatesWhen>('today');
  const [kind, setKind] = useState<PilatesClass['kind']>('reformer');
  const [minutes, setMinutes] = useState<number | undefined>();
  const [feel, setFeel] = useState<PilatesClass['feel']>();
  const [sore, setSore] = useState<boolean | undefined>();
  useEffect(() => {
    setWhen('today');
    setKind('reformer');
    setMinutes(undefined);
    setFeel(undefined);
    setSore(undefined);
  }, [open]);
  return (
    <BottomSheet open={open} onClose={onClose} title="سوّيتي كلاس بيلاتيس؟">
      <p className="mb-3 text-muted">يتسجل كنشاط إضافي، وما يغيّر ترتيب جلسات النادي.</p>
      <Choice
        label="متى؟"
        options={['today', 'yesterday', 'before'] as const}
        value={when}
        onChange={(v) => setWhen(v ?? 'today')}
        fmt={(v) => (v === 'today' ? 'اليوم' : v === 'yesterday' ? 'أمس' : 'قبل أمس')}
      />
      <Choice
        label="نوع الكلاس"
        options={['reformer', 'mat'] as const}
        value={kind}
        onChange={(v) => setKind(v ?? 'reformer')}
        fmt={(v) => KIND_AR[v]}
      />
      <Choice label="كم دقيقة؟ (اختياري)" options={MINUTES} value={minutes} onChange={setMinutes} fmt={(v) => `${v} د`} />
      <Choice
        label="كيف كان؟ (اختياري)"
        options={['easy', 'medium', 'hard'] as const}
        value={feel}
        onChange={setFeel}
        fmt={(v) => FEEL_AR[v]}
      />
      <Choice
        label="فيه شد بعضلاتك؟ (اختياري)"
        options={['yes', 'no'] as const}
        value={sore === undefined ? undefined : sore ? 'yes' : 'no'}
        onChange={(v) => setSore(v === undefined ? undefined : v === 'yes')}
        fmt={(v) => (v === 'yes' ? 'إي' : 'لا')}
      />
      <Button size="lg" block icon="check" onClick={() => onSave({ when, kind, minutes, feel, sore })}>
        سجّلي الكلاس
      </Button>
    </BottomSheet>
  );
}

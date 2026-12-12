import { useEffect, useState } from 'react';
import type { PilatesClass } from '../db/schema';
import { photosFor } from '../data/exercisePhotos';
import { FEEL_AR, KIND_AR } from '../logic/pilates';
import { BottomSheet } from './BottomSheet';
import { PhotoCaption } from './PhotoCaption';
import { Button, cx } from './ui';

export type PilatesWhen = 'today' | 'yesterday' | 'before';
export type PilatesInput = Pick<PilatesClass, 'kind' | 'minutes' | 'feel' | 'sore'> & { when: PilatesWhen };

const MINUTES = [30, 45, 55, 60] as const;
const KIND_PHOTO = { reformer: 'pilates-reformer', mat: 'pilates-mat' } as const;
const KIND_SUB: Record<PilatesClass['kind'], string> = { reformer: 'ريفورمر · على جهاز', mat: 'على المات · بدون جهاز' };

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
      <div className="mb-4 rounded-xl bg-pink-100 p-3 text-caption text-muted" data-testid="pilates-why">
        <p className="mb-1 font-semibold text-ink">ليش أسجّل الكلاس؟</p>
        <ul className="list-disc space-y-0.5 ps-4">
          <li>يتحسب يوم نشاط، فأسبوعك يطلع صحيح.</li>
          <li>أعرف إذا تعبتي أو عندك شد، وأخفف عليك تمرين النادي.</li>
          <li>ما يغيّر ترتيب جلسات النادي (أ ← ب ← ج ← د).</li>
        </ul>
      </div>
      <Choice
        label="متى؟"
        options={['today', 'yesterday', 'before'] as const}
        value={when}
        onChange={(v) => setWhen(v ?? 'today')}
        fmt={(v) => (v === 'today' ? 'اليوم' : v === 'yesterday' ? 'أمس' : 'قبل أمس')}
      />
      <p className="mb-2 font-semibold">نوع الكلاس</p>
      <div className="mb-2 flex gap-2" role="radiogroup" aria-label="نوع الكلاس">
        {(['reformer', 'mat'] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={kind === k}
            aria-label={KIND_AR[k]}
            data-testid={`pilates-kind-${k}`}
            onClick={() => setKind(k)}
            className={cx(
              'pressable flex-1 overflow-hidden rounded-xl border-2 text-center font-semibold',
              kind === k ? 'border-pink-ink bg-pink-100' : 'border-line bg-surface',
            )}
          >
            {photosFor(KIND_PHOTO[k])[0] && (
              <img src={photosFor(KIND_PHOTO[k])[0]} alt="" loading="lazy" className="h-24 w-full object-cover" />
            )}
            <span className="block px-2 pt-2" aria-hidden="true">
              {KIND_AR[k]}
            </span>
            <span className="block px-2 pb-2 text-caption font-normal text-muted" aria-hidden="true">
              {KIND_SUB[k]}
            </span>
          </button>
        ))}
      </div>
      <div className="mb-4">
        <PhotoCaption id={KIND_PHOTO[kind]} />
      </div>
      <Choice label="كم دقيقة؟ (اختياري)" options={MINUTES} value={minutes} onChange={setMinutes} fmt={(v) => `${v} د`} />
      <label className="-mt-2 mb-4 flex items-center gap-2 text-muted">
        <span>أو اكتبي المدة:</span>
        <input
          type="number"
          inputMode="numeric"
          min={5}
          max={180}
          data-testid="pilates-minutes"
          value={minutes ?? ''}
          onChange={(e) => {
            const n = Math.round(Number(e.target.value));
            setMinutes(e.target.value === '' || !Number.isFinite(n) ? undefined : Math.min(180, Math.max(1, n)));
          }}
          className="min-h-tap w-24 rounded-xl border-2 border-line bg-surface px-3 text-center font-semibold text-ink"
          aria-label="مدة الكلاس بالدقائق"
        />
        <span>دقيقة</span>
      </label>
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

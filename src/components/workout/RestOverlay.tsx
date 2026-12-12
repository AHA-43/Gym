import { PRAISE_PR, pickFresh } from '../../logic/praise';
import { useEffect, useMemo, useRef } from 'react';
import { playTimerEnd } from '../../hooks/feedback';
import { useNow } from '../../hooks/useApp';
import type { Effort } from '../../logic/progression';
import { colors } from '../../styles/tokens';
import { Icon } from '../Icon';
import { Confetti } from '../motivation';
import { Ring } from '../Ring';
import { Badge, Button, Chip, Num, T } from '../ui';

export const EFFORT_OPTIONS: readonly { value: Effort; label: string }[] = [
  { value: '0', label: '0' },
  { value: '1-2', label: '1–2' },
  { value: '3+', label: '3+' },
];

/**
 * Full-screen rest timer: ring + time, +15 s / skip, effort check (optional),
 * preview of what's next. Auto-closes shortly after the end (sound if enabled).
 */
export function RestOverlay({
  endsAt,
  total,
  onAdd,
  onSkip,
  onDone,
  sound,
  effort,
  onEffort,
  nextLabel,
  nextDetail,
  isPR,
  honestyMessage,
  cue,
  cheer,
}: {
  endsAt: number;
  total: number;
  onAdd: () => void;
  onSkip: () => void;
  onDone: () => void;
  sound: boolean;
  effort: Effort | undefined;
  onEffort: (e: Effort | undefined) => void;
  nextLabel: string;
  nextDetail?: string;
  isPR?: boolean;
  honestyMessage?: string;
  /** Caution for the next exercise (first set). */
  cue?: string;
  cheer?: string;
}) {
  const now = useNow(250);
  // Stable while the overlay is open (the +15 s button moves endsAt); skips lines that repeat «رقم جديد».
  const prWord = useMemo(
    () =>
      pickFresh(
        PRAISE_PR.filter((w) => !w.includes('رقم جديد')),
        [],
        Date.now() / 1000,
      ).replace('!', ''),
    [],
  );
  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const finished = left === 0;
  const fired = useRef(false);
  const skipRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    skipRef.current?.focus();
  }, []);

  useEffect(() => {
    if (finished && !fired.current) {
      fired.current = true;
      playTimerEnd(sound);
      const t = window.setTimeout(onDone, 1600);
      return () => window.clearTimeout(t);
    }
    if (!finished) fired.current = false;
    return undefined;
  }, [finished, sound, onDone]);

  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, '0');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="وقت الراحة"
      className="anim-overlay fixed inset-0 z-50 flex flex-col overflow-y-auto bg-bg"
    >
      <div className="safe-top mx-auto flex w-full max-w-xl flex-1 flex-col items-center gap-4 px-4 pb-4 pt-6">
        <div className="text-center">
          <p className="text-heading">{finished ? 'يلا، الجولة الجاية!' : 'خذي راحتك'}</p>
          {cheer && !finished && <p className="mt-0.5 text-muted">{cheer}</p>}
        </div>
        {isPR && (
          <>
            <Confetti pieces={26} />
            <span className="peak-burst">
              <Badge tone="pink" icon="trophy" className="anim-pop px-4 py-1 text-body">
                رقم جديد لك! {prWord}
              </Badge>
            </span>
          </>
        )}
        <Ring
          timer
          value={total ? left / total : 0}
          size={232}
          stroke={16}
          color={finished ? colors.success.DEFAULT : colors.pink.ink}
          label={`باقي ${left} ثانية`}
        >
          <span className="num text-[3.5rem] font-bold leading-none" aria-live="off">
            {mm}:{ss}
          </span>
          <span className="mt-1 flex items-center gap-1 text-caption text-muted">
            <Icon name="clock" size={16} /> راحة
          </span>
        </Ring>
        <span className="sr-only" aria-live="polite">
          {finished ? 'خلصت الراحة' : left % 30 === 0 ? `باقي ${left} ثانية` : ''}
        </span>

        {honestyMessage && <p className="rounded-lg bg-blue-100 p-3 text-center font-semibold text-blue-ink">{honestyMessage}</p>}

        <fieldset className="w-full rounded-xl bg-surface p-3 shadow-soft">
          <legend className="sr-only">كم تقدرين زيادة؟ (اختياري)</legend>
          <p className="mb-2 text-center font-semibold" aria-hidden="true">
            كم تقدرين زيادة؟ <span className="text-caption font-normal text-muted">(اختياري)</span>
          </p>
          <div className="flex justify-center gap-2">
            {EFFORT_OPTIONS.map((o) => (
              <Chip
                key={o.value}
                tone="neutral"
                selected={effort === o.value}
                onClick={() => onEffort(effort === o.value ? undefined : o.value)}
                aria-label={`أقدر ${o.label === '3+' ? '3 أو أكثر' : o.label} زيادة`}
                className="min-w-[72px] justify-center text-heading"
              >
                <Num>{o.label}</Num>
              </Chip>
            ))}
          </div>
        </fieldset>

        <div className="w-full rounded-xl border-2 border-dashed border-blue-300 p-3 text-center">
          <p className="text-caption text-muted">الجاية</p>
          <p className="font-semibold">{nextLabel}</p>
          {nextDetail && (
            <p className="text-muted">
              <T>{nextDetail}</T>
            </p>
          )}
          {cue && (
            <p className="mt-2 rounded-lg bg-pink-100 px-3 py-2 text-caption font-semibold text-pink-ink">
              انتبهي: <span className="font-normal text-navy">{cue}</span>
            </p>
          )}
        </div>
      </div>
      <div className="safe-bottom sticky bottom-0 mx-auto flex w-full max-w-xl gap-3 bg-bg px-4 pt-2">
        <Button variant="secondary" size="lg" onClick={onAdd} className="flex-1" aria-label="أضيفي 15 ثانية">
          <Num>+15</Num> ث
        </Button>
        <Button ref={skipRef} size="lg" onClick={onSkip} className="flex-[2]" iconEnd="next">
          {finished ? 'يلا نكمل' : 'تخطي الراحة'}
        </Button>
      </div>
    </div>
  );
}

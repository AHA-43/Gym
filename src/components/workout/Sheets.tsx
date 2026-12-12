import type { ExerciseDef } from '../../data/types';
import { STOP_SIGNS } from '../../data/guide';
import type { SetLog } from '../../db/schema';
import { type LiftBlock, slotComplete, workSetsFor } from '../../logic/sessionModel';
import { activeExercise } from '../../data/exercises';
import { useFlip } from '../../hooks/useFlip';
import { BottomSheet } from '../BottomSheet';
import { HoldButton } from '../HoldButton';
import { Icon } from '../Icon';
import { ExerciseMedia } from '../ExerciseMedia';
import { Badge, Button, IconButton, Num, cx } from '../ui';

const OptionButton = ({
  title,
  body,
  onClick,
  ex,
  icon,
}: {
  title: string;
  body?: string;
  onClick: () => void;
  ex?: ExerciseDef;
  icon?: Parameters<typeof Icon>[0]['name'];
}) => (
  <button
    type="button"
    onClick={onClick}
    className="pressable flex min-h-tap-lg w-full items-center gap-3 rounded-xl border-2 border-line bg-surface p-3 text-start hover:border-blue-300"
  >
    {ex ? (
      <ExerciseMedia id={ex.id} name={ex.illustration} className="h-14 w-20 shrink-0" />
    ) : (
      icon && (
        <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-ink">
          <Icon name={icon} />
        </span>
      )
    )}
    <span className="min-w-0 flex-1">
      <span className="block font-semibold">{title}</span>
      {body && <span className="block text-caption text-muted">{body}</span>}
    </span>
    <Icon name="next" size={20} className="shrink-0 text-muted" />
  </button>
);

/** «بدّلي التمرين» — busy machine or just not today: pick any alternative, go back, or do it later. */
export function BusySheet({
  open,
  onClose,
  main,
  alts,
  current,
  usingAlt,
  canLater,
  onUseAlt,
  onUseMain,
  onLater,
}: {
  open: boolean;
  onClose: () => void;
  main: ExerciseDef;
  alts: readonly ExerciseDef[];
  current: ExerciseDef;
  usingAlt: boolean;
  canLater: boolean;
  onUseAlt: (id: string) => void;
  onUseMain: () => void;
  onLater: () => void;
}) {
  return (
    <BottomSheet open={open} onClose={onClose} title="بدّلي التمرين">
      <p className="mb-3 text-muted">الجهاز مشغول؟ أو ما تبغينه اليوم؟ لا تنتظرين، اختاري وحدة:</p>
      <div className="space-y-3">
        {usingAlt && <OptionButton title={`رجعي لـ ${main.nameAr}`} body="التمرين الأساسي" ex={main} onClick={onUseMain} />}
        {alts
          .filter((a) => a.id !== current.id)
          .map((a, i) => (
            <OptionButton
              key={a.id}
              title={`${usingAlt ? 'بديل ثاني' : 'البديل'}: ${a.nameAr}`}
              body={i === 0 && !usingAlt && main.alternativeNote ? `${a.muscles} · ${main.alternativeNote}` : a.muscles}
              ex={a}
              onClick={() => onUseAlt(a.id)}
            />
          ))}
        {canLater && <OptionButton title="سوّي اللي بعده وارجعي له" body="نحطه في «بعدين» آخر التمرين" icon="later" onClick={onLater} />}
      </div>
    </BottomSheet>
  );
}

/** «أحس بألم» — stop, show stop-signs, offer alternative / skip / end. No judgement. */
export function PainSheet({
  open,
  onClose,
  alt,
  usingAlt,
  onAlt,
  onSkip,
  onEnd,
}: {
  open: boolean;
  onClose: () => void;
  alt?: ExerciseDef;
  usingAlt: boolean;
  onAlt: () => void;
  onSkip: () => void;
  onEnd: () => void;
}) {
  return (
    <BottomSheet open={open} onClose={onClose} title="أحس بألم">
      <p className="mb-3 font-semibold">وقفي هالتمرين الحين. سوّيتي الصح إنك انتبهتي لجسمك.</p>
      <div className="mb-4 rounded-xl border-2 border-danger/30 bg-danger-bg p-3">
        <p className="mb-2 flex items-center gap-2 font-bold text-danger">
          <Icon name="alert" size={20} /> وقفي تمرين اليوم لو حسيتي بـ:
        </p>
        <ul className="list-disc space-y-1 ps-6 text-navy">
          {STOP_SIGNS.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <p className="mt-2 text-caption text-muted">ولو الألم استمر، راجعي الطبيب.</p>
      </div>
      <div className="space-y-3">
        {alt && !usingAlt && (
          <OptionButton title={`جربي البديل: ${alt.nameAr}`} body="بوزن خفيف، ووقفي لو رجع الألم" ex={alt} onClick={onAlt} />
        )}
        <OptionButton title="تخطي هالتمرين" body="ونكمل الباقي" icon="next" onClick={onSkip} />
        <OptionButton title="أنهي تمرين اليوم" body="عادي، الراحة جزء من التمرين" icon="heart" onClick={onEnd} />
      </div>
    </BottomSheet>
  );
}

/** Session order: jump, reorder, see the «بعدين» slot. */
export function OrderSheet({
  open,
  onClose,
  block,
  blockIndex,
  sets,
  cursor,
  onJump,
  onMove,
}: {
  open: boolean;
  onClose: () => void;
  block: LiftBlock;
  blockIndex: number;
  sets: readonly SetLog[];
  cursor: number;
  onJump: (c: number) => void;
  onMove: (c: number, d: -1 | 1) => void;
}) {
  const listRef = useFlip<HTMLOListElement>([block.order.join(','), open]);
  return (
    <BottomSheet open={open} onClose={onClose} title="ترتيب التمارين">
      <ol ref={listRef} className="space-y-2">
        {block.order.map((si, c) => {
          const slot = block.slots[si]!;
          const ex = activeExercise(slot);
          const n = workSetsFor(sets, blockIndex, si).length;
          const done = slotComplete(slot, n);
          return (
            <li
              key={si}
              data-flip={si}
              className={cx('flex items-center gap-2 rounded-xl bg-surface p-2 shadow-soft', c === cursor && 'ring-2 ring-pink-ink')}
            >
              <button
                type="button"
                onClick={() => onJump(c)}
                className="pressable flex min-h-tap min-w-0 flex-1 items-center gap-2 rounded-lg p-1 text-start"
              >
                <ExerciseMedia id={ex.id} name={ex.illustration} className="h-11 w-16 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{ex.nameAr}</span>
                  <span className="flex flex-wrap items-center gap-1 text-caption text-muted">
                    <Num>
                      {n}/{slot.sets}
                    </Num>
                    جولات
                    {slot.later && <Badge tone="warning">بعدين</Badge>}
                    {slot.skipped && <Badge tone="neutral">متخطى</Badge>}
                    {slot.painStopped && <Badge tone="neutral">وقفتيه</Badge>}
                    {done && !slot.skipped && !slot.painStopped && (
                      <Badge tone="success" icon="check">
                        خلص
                      </Badge>
                    )}
                  </span>
                </span>
              </button>
              <div className="flex flex-col">
                <IconButton icon="up" label={`قدّمي ${ex.nameAr}`} onClick={() => onMove(c, -1)} disabled={c === 0} />
                <IconButton icon="down" label={`أخّري ${ex.nameAr}`} onClick={() => onMove(c, 1)} disabled={c === block.order.length - 1} />
              </div>
            </li>
          );
        })}
      </ol>
    </BottomSheet>
  );
}

/** Secondary actions that don't fit the row: light day, skip, end. */
export function MoreSheet({
  open,
  onClose,
  light,
  onToggleLight,
  onSkip,
  onEnd,
  onHowTo,
  onDelete,
}: {
  open: boolean;
  onClose: () => void;
  light: boolean;
  onToggleLight: () => void;
  onSkip: () => void;
  onEnd: () => void;
  onHowTo: () => void;
  onDelete: () => void;
}) {
  return (
    <BottomSheet open={open} onClose={onClose} title="خيارات">
      <div className="space-y-3">
        <button
          type="button"
          role="switch"
          aria-checked={light}
          onClick={onToggleLight}
          className="pressable flex min-h-tap-lg w-full items-center gap-3 rounded-xl bg-surface p-3 text-start shadow-soft"
        >
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-pink-100 text-pink-ink">
            <Icon name="feather" />
          </span>
          <span className="flex-1">
            <span className="block font-semibold">يوم خفيف</span>
            <span className="block text-caption text-muted">جولة أقل بكل تمرين، وبدون زيادة وزن اليوم</span>
          </span>
          <span
            aria-hidden="true"
            className={cx('relative h-8 w-14 rounded-full transition-colors duration-base', light ? 'bg-pink-ink' : 'bg-[#C9D2E0]')}
          >
            <span
              className={cx(
                'absolute top-1 h-6 w-6 rounded-full bg-surface shadow transition-all duration-base',
                light ? 'start-7' : 'start-1',
              )}
            />
          </span>
          <span className="sr-only">{light ? 'مفعّل' : 'مو مفعّل'}</span>
        </button>
        <OptionButton title="طريقة الأداء" body="الخطوات والتنبيه" icon="list" onClick={onHowTo} />
        <OptionButton title="تخطي هالتمرين" icon="next" onClick={onSkip} />
        <OptionButton title="أنهي تمرين اليوم" body="ينحفظ اللي سويتيه" icon="check" onClick={onEnd} />
        <HoldButton title="احذفي هالتمرين" body="كان تجربة؟ نحذفه كأنه ما صار (وتقدرين تتراجعين)" icon="trash" onConfirm={onDelete} />
      </div>
    </BottomSheet>
  );
}

export interface InputIssue {
  field: 'weight' | 'reps';
  messageAr: string;
  /** Likely intended value (misplaced decimal etc.). */
  suggested?: number;
}

/** Forgiving input: explains the odd number and offers the likely fix in one tap. */
export function ConfirmJumpSheet({
  open,
  onClose,
  issue,
  onKeep,
  onFix,
}: {
  open: boolean;
  onClose: () => void;
  issue: InputIssue | null;
  onKeep: () => void;
  onFix: (v: number) => void;
}) {
  const unit = issue?.field === 'reps' ? 'تكرار' : 'كجم';
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={issue?.suggested !== undefined ? 'تقصدين رقم ثاني؟' : 'متأكدة من الرقم؟'}
      footer={
        <div className="flex flex-col gap-2">
          {issue?.suggested !== undefined && (
            <Button size="lg" block icon="check" onClick={() => onFix(issue.suggested!)}>
              <Num>{issue.suggested}</Num> {unit} — سجّليها
            </Button>
          )}
          <div className="flex gap-3">
            <Button variant="secondary" size="lg" className="flex-1" onClick={onClose}>
              أعدّل
            </Button>
            <Button variant={issue?.suggested !== undefined ? 'secondary' : 'primary'} size="lg" className="flex-1" onClick={onKeep}>
              إيه، كذا صح
            </Button>
          </div>
        </div>
      }
    >
      <p>{issue?.messageAr}</p>
    </BottomSheet>
  );
}

import { Icon } from '../Icon';
import { ExerciseMedia } from '../ExerciseMedia';
import { SwipeAction } from '../SwipeAction';
import { Badge, Button, Callout, IconButton, KgReps, Num, ProgressDots, T, cx } from '../ui';
import { EFFORT_HINT_AR, warmupSets } from '../../logic/program';
import { WARMUP } from '../../data/program';
import { fmtKg, type Suggestion } from '../../logic/progression';
import { slotComplete, workSetsFor, type LiftBlock } from '../../logic/sessionModel';
import type { ExerciseDef } from '../../data/types';
import type { MachineSetting, SetLog, SlotState } from '../../db/schema';
import type { Rec } from '../../logic/adaptiveEngine';
import type { LivePivot } from '../../logic/predictiveCoachEngine';

/**
 * Presentational pieces of the lift screen. State, data loading and actions
 * stay in screens/Workout.tsx; these components only render what they are given.
 */

export function LiftHeader({
  position,
  leftExercises,
  slot,
  doneCount,
  block,
  blockIndex,
  sets,
  cursor,
  light,
  onClose,
  onOrder,
}: {
  position: string;
  leftExercises: number;
  slot: SlotState;
  doneCount: number;
  block: LiftBlock;
  blockIndex: number;
  sets: SetLog[];
  cursor: number;
  light?: boolean;
  onClose: () => void;
  onOrder: () => void;
}) {
  return (
    <header className="scroll-shadow safe-top sticky top-0 z-30 border-b border-line bg-bg/95 backdrop-blur">
      <div className="mx-auto flex max-w-xl items-center gap-2 px-2 py-1">
        <IconButton icon="close" label="اطلعي — التمرين ينحفظ" onClick={onClose} />
        <div className="flex min-w-0 flex-1 flex-col items-center">
          <p className="font-semibold" aria-live="polite">
            {position}
            {leftExercises > 0 && (
              <span className="font-normal text-muted">
                {' '}
                · {leftExercises === 1 ? 'باقي تمرين وحد' : leftExercises === 2 ? 'باقي تمرينين' : `باقي ${leftExercises} تمارين`}
              </span>
            )}
          </p>
          <ProgressDots
            total={slot.sets}
            done={Math.min(doneCount, slot.sets)}
            label={`الجولة ${Math.min(doneCount + 1, slot.sets)} من ${slot.sets}، خلصتي ${doneCount}`}
          />
        </div>
        <IconButton icon="list" label="ترتيب التمارين" onClick={onOrder} />
      </div>
      {/* Exercise progress: one segment per exercise (filled = done, partial = in progress) */}
      <div className="mx-auto flex max-w-xl gap-1 px-4 pb-2" aria-hidden="true">
        {block.order.map((oi, c) => {
          const sl = block.slots[oi]!;
          const n = workSetsFor(sets, blockIndex, oi).length;
          const frac = slotComplete(sl, n) ? 1 : Math.min(1, n / sl.sets);
          return (
            <span key={oi} className={cx('h-1.5 flex-1 overflow-hidden rounded-full bg-[#DCE3EE]', c === cursor && 'ring-2 ring-pink-100')}>
              <span className="journey-fill block h-full rounded-full transition-all duration-slow" style={{ width: `${frac * 100}%` }} />
            </span>
          );
        })}
      </div>
      {light && (
        <p className="pb-1 text-center">
          <Badge tone="pink" icon="feather">
            يوم خفيف
          </Badge>
        </p>
      )}
    </header>
  );
}

export function ExerciseHead({
  ex,
  slot,
  hasAlts,
  firstTime,
  showEnglish,
  onZoom,
  onBusy,
}: {
  ex: ExerciseDef;
  slot: SlotState;
  hasAlts: boolean;
  firstTime: boolean;
  showEnglish?: boolean;
  onZoom: () => void;
  onBusy: () => void;
}) {
  return (
    <div className="flex items-start gap-3">
      <button
        type="button"
        onClick={onZoom}
        aria-label={`كبّري رسمة ${ex.nameAr} وشوفي ضبط الجهاز`}
        className="pressable relative w-[38%] max-w-[144px] shrink-0 rounded-lg"
      >
        <ExerciseMedia id={ex.id} name={ex.illustration} className="wipe-in h-auto w-full rounded-lg" animate={firstTime} loop inert />
        <span
          className="absolute bottom-1 start-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-surface/90 text-blue-ink shadow-soft"
          aria-hidden="true"
        >
          <Icon name="plus" size={14} />
        </span>
      </button>
      <div className="min-w-0 flex-1">
        <h1 className="text-title">{ex.nameAr}</h1>
        {showEnglish && (
          <p className="text-caption text-muted" lang="en" dir="ltr" style={{ textAlign: 'right' }}>
            {ex.nameEn}
          </p>
        )}
        <p className="text-caption text-muted">{ex.muscles}</p>
        <div className="mt-1 flex flex-wrap gap-1">
          {slot.useAlt && (
            <Badge tone="warning" icon="swap">
              البديل
            </Badge>
          )}
          {slot.later && <Badge tone="neutral">من «بعدين»</Badge>}
          {slot.heavy && <Badge tone="pink">أثقل · 8–10</Badge>}
        </div>
        {hasAlts && (
          <button
            type="button"
            onClick={onBusy}
            className="pressable mt-2 inline-flex min-h-tap items-center gap-1.5 rounded-full border-2 border-blue-300 px-3 text-caption font-semibold text-blue-ink"
          >
            <Icon name="swap" size={16} />
            بدّلي التمرين
          </button>
        )}
      </div>
    </div>
  );
}

/** Machine settings chip — recognition over recall. */
export function MachineChip({ text, photo, onOpen }: { text: string | null | undefined; photo?: boolean; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cx(
        'pressable mt-3 flex min-h-tap w-full items-center gap-2 rounded-lg px-3 text-start',
        text ? 'bg-blue-100 text-blue-ink' : 'border-2 border-dashed border-blue-300 text-blue-ink',
      )}
    >
      <Icon name="settings" size={20} />
      <span className="min-w-0 flex-1 truncate font-semibold">{text ? `إعدادات الجهاز: ${text}` : 'أضيفي إعدادات الجهاز'}</span>
      {photo && <Icon name="camera" size={18} />}
      <Icon name="next" size={18} />
    </button>
  );
}

/** Plan + last time. `loaded` = the history query has resolved. */
export function PlanLine({
  ex,
  slot,
  last,
  loaded,
}: {
  ex: ExerciseDef;
  slot: SlotState;
  last?: { weight: number; reps: number } | null;
  loaded: boolean;
}) {
  return (
    <>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p className="font-semibold">
          <Num>
            {slot.sets} × {slot.reps[0] === slot.reps[1] ? slot.reps[0] : `${slot.reps[0]}–${slot.reps[1]}`}
          </Num>{' '}
          {ex.repsNote ?? ''}
        </p>
        {last ? (
          <p className="text-muted">
            المرة اللي فاتت: <KgReps className="font-semibold text-navy" kg={fmtKg(last.weight)} reps={last.reps} />
          </p>
        ) : (
          loaded && <p className="text-muted">أول مرة على هالجهاز</p>
        )}
      </div>
      <p className="text-caption text-muted">{EFFORT_HINT_AR[slot.effort]}</p>
    </>
  );
}

export function WarmupCard({ showWeights, weight, onDone }: { showWeights: boolean; weight: number; onDone: () => void }) {
  return (
    <div className="mt-3 rounded-xl bg-surface p-3 shadow-soft">
      <p className="flex items-center gap-2 font-semibold">
        <Icon name="clock" size={20} className="text-blue-ink" /> الإحماء أول
      </p>
      <p className="mt-1">
        <T>{WARMUP.warmup.headline}</T>
      </p>
      {showWeights && weight > 2.5 && (
        <p className="mt-1 text-muted">
          بعدها:{' '}
          {warmupSets(weight).map((w, i) => (
            <span key={i}>
              {i > 0 && '، '}
              جولة <KgReps kg={fmtKg(w.weight)} reps={w.reps} />
            </span>
          ))}
        </p>
      )}
      <Button variant="ghost" className="mt-1 -ms-3" icon="check" onClick={onDone}>
        خلصت الإحماء
      </Button>
    </div>
  );
}

export function PivotCard({ pivot, onApply, onDismiss }: { pivot: LivePivot; onApply: () => void; onDismiss: () => void }) {
  return (
    <Callout outlined className="mt-3 text-navy" role="note" data-pivot>
      <p className="flex items-center gap-2 font-bold text-blue-ink">
        <Icon name="star" size={20} /> تكييف الحصة
      </p>
      <p className="mt-1">{pivot.messageAr}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button icon="check" onClick={onApply}>
          تكييف الحصة الآن
        </Button>
        <Button variant="ghost" onClick={onDismiss}>
          لا، كمّلي كما هي
        </Button>
      </div>
    </Callout>
  );
}

export function SmartCard({
  smart,
  onApplyWeight,
  onApplyOther,
}: {
  smart: Rec;
  onApplyWeight: (weight: number, reps: number) => void;
  onApplyOther: () => void;
}) {
  return (
    <Callout tone="pink" outlined className="mt-3 text-navy" role="note" data-smart={smart.kind}>
      <p className="flex items-center gap-2 font-bold text-pink-ink">
        <Icon name="star" size={20} /> {smart.title}
      </p>
      <p className="mt-1">
        <T>{smart.body}</T>
      </p>
      {smart.action.type === 'weight' ? (
        <Button
          className="mt-2"
          icon="check"
          onClick={() =>
            onApplyWeight(smart.action.type === 'weight' ? smart.action.weight : 0, smart.action.type === 'weight' ? smart.action.reps : 0)
          }
        >
          {smart.kind === 'progress' ? 'تطبيق الوزن المقترح' : smart.actionLabel}
        </Button>
      ) : (
        <Button className="mt-2" variant="secondary" onClick={onApplyOther}>
          {smart.actionLabel}
        </Button>
      )}
    </Callout>
  );
}

export function SuggestionCard({ sug }: { sug: Suggestion }) {
  return (
    <Callout className="mt-3 text-navy" role="note">
      <p className="flex items-start gap-2">
        <Icon
          name={sug.kind === 'increase' || sug.kind === 'honesty-up' ? 'star' : 'info'}
          size={20}
          className="mt-0.5 shrink-0 text-blue-ink"
        />
        <span>
          <T>{sug.messageAr}</T>
        </span>
      </p>
      {sug.plateauNote && <p className="mt-2 text-muted">{sug.plateauNote}</p>}
      <p className="mt-1 text-caption text-muted">اقتراح بس — تقدرين تغيّرين الوزن.</p>
    </Callout>
  );
}

/** Sets logged so far today; the last one can be removed (swipe or trash). */
export function SetHistory({ done, onRemoveLast }: { done: SetLog[]; onRemoveLast: (d: SetLog) => void }) {
  return (
    <ol className="mt-3 space-y-2" aria-label="جولاتك اليوم">
      {done.map((d, i) => {
        const last = i === done.length - 1;
        const row = (
          <div className="flex items-center gap-2 rounded-xl bg-surface px-3 py-2 text-caption font-semibold shadow-soft">
            <Icon name="check" size={16} className="text-success" />
            <span className="flex-1">
              جولة {i + 1}:{' '}
              <Num>
                {fmtKg(d.weight)} × {d.reps}
              </Num>
            </span>
            {d.isPR && <Icon name="trophy" size={16} className="text-pink-ink" aria-label="رقم جديد" />}
            {last && <IconButton icon="trash" label={`احذفي جولة ${i + 1}`} onClick={() => onRemoveLast(d)} />}
          </div>
        );
        return (
          <li key={d.id}>
            {last ? (
              <SwipeAction label="احذفي" tone="pink" icon={<Icon name="trash" size={24} />} onCommit={() => onRemoveLast(d)}>
                {row}
              </SwipeAction>
            ) : (
              row
            )}
          </li>
        );
      })}
    </ol>
  );
}

export type { MachineSetting };

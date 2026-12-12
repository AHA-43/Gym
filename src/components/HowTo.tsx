import { videoUrl } from '../data/exercises';
import type { ExerciseDef } from '../data/types';
import { Icon } from './Icon';
import { SEAT_NUMBER_NOTE, SETUP } from '../data/setup';
import { T } from './ui';

export function Steps({ ex }: { ex: ExerciseDef }) {
  return (
    <ol className="space-y-2">
      {ex.steps.map((s, i) => (
        <li key={i} className="flex gap-3">
          <span className="num inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-caption font-bold text-blue-ink">
            {i + 1}
          </span>
          <span>
            <T>{s}</T>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function Caution({ ex }: { ex: ExerciseDef }) {
  return (
    <p className="flex gap-2 rounded-lg bg-pink-100 p-3 font-semibold text-pink-ink">
      <Icon name="alert" size={20} className="mt-0.5 shrink-0" />
      <span>
        انتبهي:{' '}
        <span className="font-normal text-navy">
          <T>{ex.caution}</T>
        </span>
      </span>
    </p>
  );
}

export function HowTo({ ex }: { ex: ExerciseDef }) {
  return (
    <div className="space-y-3">
      <Steps ex={ex} />
      <Caution ex={ex} />
      <div>
        <p className="text-caption font-semibold text-blue-ink">الفائدة</p>
        <p>
          <T>{ex.benefit}</T>
        </p>
      </div>
    </div>
  );
}

export function VideoLink({ ex, compact }: { ex: ExerciseDef; compact?: boolean }) {
  return (
    <a
      href={videoUrl(ex)}
      target="_blank"
      rel="noopener noreferrer"
      className={
        compact
          ? 'pressable inline-flex min-h-tap items-center gap-2 rounded-full bg-pink-100 px-4 font-semibold text-pink-ink'
          : 'pressable inline-flex min-h-tap items-center gap-2 rounded-lg bg-rose px-4 font-semibold text-white'
      }
    >
      <Icon name="play" size={18} />
      فيديو الشرح
      <span className="sr-only">(يفتح يوتيوب)</span>
    </a>
  );
}

/** «ضبط الجهاز والجلسة»: where the seat, pads, shoulders and knees should be. */
export function SetupGuideView({ ex, compact }: { ex: ExerciseDef; compact?: boolean }) {
  const g = SETUP[ex.id];
  if (!g) return null;
  return (
    <div className="space-y-2">
      <ul className="space-y-2">
        {g.items.map((it) => (
          <li key={it.part} className="flex gap-2 rounded-lg bg-surface p-2.5 shadow-soft">
            <Icon name="settings" size={18} className="mt-1 shrink-0 text-blue-ink" />
            <span>
              <span className="font-semibold">{it.part}: </span>
              <T>{it.how}</T>
            </span>
          </li>
        ))}
      </ul>
      <p className="flex gap-2 rounded-lg bg-success-bg p-2.5 text-success">
        <Icon name="check" size={18} className="mt-1 shrink-0" />
        <span>
          <span className="font-semibold">علامة إنه مضبوط: </span>
          <span className="text-navy">
            <T>{g.check}</T>
          </span>
        </span>
      </p>
      {!compact && <p className="text-caption text-muted">{SEAT_NUMBER_NOTE}</p>}
    </div>
  );
}

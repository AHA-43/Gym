import { nearestMilestone, type MilestoneLike } from '../logic/gradient';
import type { Achievement } from '../logic/achievements';
import { DuoIcon } from './DuoIcon';
import { Card, Num } from './ui';

const DUO: Record<Achievement['icon'], 'trophy' | 'muscle' | 'heart' | 'tape' | 'sneaker' | 'gear' | 'checklist' | 'sparkle'> = {
  star: 'sparkle',
  heart: 'heart',
  trophy: 'trophy',
  lift: 'muscle',
  check: 'checklist',
  ruler: 'tape',
  steps: 'sneaker',
  feather: 'sparkle',
  settings: 'gear',
  habits: 'checklist',
};

/** Goal-gradient: always show the achievement she is closest to, with a bar that fills toward it. */
export function GoalGradient({ list, onOpen }: { list: readonly MilestoneLike<Achievement>[]; onOpen: () => void }) {
  const n = nearestMilestone(list);
  if (!n) return null;
  const close = n.pct >= 50;
  return (
    <Card className="mt-3">
      <button
        type="button"
        onClick={onOpen}
        className="pressable block w-full rounded-lg text-start"
        aria-label={`أقرب إنجاز: ${n.a.title}، باقي ${n.remaining}`}
      >
        <div className="flex items-center gap-3">
          <span className="gradient-tile inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-navy">
            <DuoIcon name={DUO[n.a.icon]} tone={close ? 'sun' : 'blue'} size={28} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-caption font-semibold text-muted">{close ? 'قربتي!' : 'هدفك الجاي'}</p>
            <p className="font-semibold">{n.a.title}</p>
            <p className="text-caption text-muted">
              <Num>{n.current}</Num> من <Num>{n.target}</Num> · باقي <Num>{n.remaining}</Num>
            </p>
          </div>
        </div>
      </button>
      <div
        className="mt-3 h-2.5 overflow-hidden rounded-full bg-blue-100"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={n.target}
        aria-valuenow={n.current}
        aria-label={`تقدمك نحو ${n.a.title}`}
      >
        <div className="journey-fill fill-grow h-full rounded-full" style={{ width: `${Math.max(4, n.pct)}%` }} />
      </div>
    </Card>
  );
}

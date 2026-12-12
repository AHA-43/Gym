import { useNavigate } from 'react-router-dom';
import { DAYS, SATURDAY_ARMS_FROM_WEEK, SESSION_TOTAL_MINUTES } from '../data/days';
import { getExercise } from '../data/exercises';
import type { DayId } from '../data/types';
import { createSession } from '../db/repo';
import type { Settings } from '../db/schema';
import { unlockAudio } from '../hooks/feedback';
import { planSession, saturdayCardio } from '../logic/program';
import { Icon } from './Icon';
import { ExerciseMedia } from './ExerciseMedia';
import { Num, T, cx } from './ui';

export function DayLetter({ id, size = 'md' }: { id: DayId; size?: 'md' | 'lg' }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-lg font-bold text-white shadow-soft',
        id === 'D' ? 'bg-rose' : 'bg-sky',
        size === 'lg' ? 'h-14 w-14 text-title' : 'h-10 w-10 text-heading',
      )}
    >
      {id}
    </span>
  );
}

/** Compact list of the day's exercises with thumbnails and this week's sets × reps. */
export function ExerciseList({ dayId, week, saturdayArms }: { dayId: DayId; week: number; saturdayArms?: boolean }) {
  const blocks = planSession(dayId, Math.max(1, week), { saturdayArms });
  const lifts = blocks.flatMap((b) => (b.type === 'lift' ? b.slots.map((s) => ({ ...s, label: b.label })) : []));
  return (
    <ol className="divide-y divide-line">
      {lifts.map((s, i) => {
        const ex = getExercise(s.exerciseId);
        return (
          <li key={`${s.label}-${i}`} className="flex items-center gap-3 py-2">
            <ExerciseMedia id={ex.id} name={ex.illustration} className="h-11 w-16 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{ex.nameAr}</p>
              <p className="text-caption text-muted">
                <Num>
                  {s.prescription.sets} ×{' '}
                  {s.prescription.reps[0] === s.prescription.reps[1]
                    ? s.prescription.reps[0]
                    : `${s.prescription.reps[0]}–${s.prescription.reps[1]}`}
                </Num>
                {s.label === 'abs' && ' · بعد الكارديو'}
                {s.label === 'arms' && ' · ذراع قبل الكارديو'}
                {s.prescription.heavy && ' · أثقل'}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function dayDurationAr(dayId: DayId, week: number): string {
  if (dayId === 'D') return `${saturdayCardio(Math.max(1, week)).minutesAr} د + بطن`;
  return `${SESSION_TOTAL_MINUTES} د`;
}

export function useStartWorkout(settings: Settings, today: string, week: number) {
  const nav = useNavigate();
  return async (dayId: DayId, light = false) => {
    unlockAudio();
    await createSession({
      dayId,
      date: today,
      week: Math.max(1, week),
      light,
      saturdayArms: dayId === 'D' && settings.saturdayArms && week >= SATURDAY_ARMS_FROM_WEEK,
    });
    nav('/workout');
  };
}

export function DayHeader({ dayId }: { dayId: DayId }) {
  const d = DAYS[dayId];
  return (
    <div className="flex items-center gap-3">
      <DayLetter id={dayId} size="lg" />
      <div className="min-w-0">
        <p className="text-caption font-semibold text-pink-ink">{d.ordinalAr}</p>
        <h2 className="text-title">{d.nameAr}</h2>
        <p className="text-caption text-muted">{d.focusAr}</p>
      </div>
    </div>
  );
}

export function Duration({ dayId, week }: { dayId: DayId; week: number }) {
  return (
    <p className="flex items-center gap-1 text-muted">
      <Icon name="clock" size={18} /> تقريبًا <T>{dayDurationAr(dayId, week)}</T>
    </p>
  );
}

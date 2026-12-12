import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { DayHeader, Duration, ExerciseList, useStartWorkout } from '../components/DayPreview';
import { Screen } from '../components/TabBar';
import { Button, Card, Disclosure, RowLink, Skeleton } from '../components/ui';
import { DAYS } from '../data/days';
import { WEEKLY_SCHEDULE_INTRO } from '../data/guide';
import type { DayId } from '../data/types';
import { getActiveSession } from '../db/repo';
import { useProgram, useSettings, useToday } from '../hooks/useApp';

/** «التمرين» tab: resume, today's day first, any other day on demand. */
export function Train() {
  const settings = useSettings();
  const today = useToday();
  const prog = useProgram(settings, today);
  const active = useLiveQuery(async () => (await getActiveSession()) ?? null, []);
  const nav = useNavigate();
  if (!settings || !prog || active === undefined)
    return (
      <Screen title="التمرين">
        <Skeleton className="h-64" />
      </Screen>
    );
  return (
    <TrainView
      settings={settings}
      today={today}
      week={prog.week}
      nextDay={prog.next.dayId}
      active={!!active}
      onResume={() => nav('/workout')}
      onLib={() => nav('/more/exercises')}
      onHome={() => nav('/home-workout')}
    />
  );
}

function TrainView({
  settings,
  today,
  week,
  nextDay,
  active,
  onResume,
  onLib,
  onHome,
}: {
  settings: NonNullable<ReturnType<typeof useSettings>>;
  today: string;
  week: number;
  nextDay: DayId;
  active: boolean;
  onResume: () => void;
  onLib: () => void;
  onHome: () => void;
}) {
  const start = useStartWorkout(settings, today, week);
  const todayId: DayId = nextDay;
  const ids: DayId[] = ['A', 'B', 'C', 'D'];
  const ordered = [todayId, ...ids.filter((i) => i !== todayId)];
  return (
    <Screen title="التمرين">
      {active && (
        <Card className="mb-4 border-2 border-pink-400">
          <p className="font-semibold">عندك تمرين شغال</p>
          <Button size="lg" block className="mt-2" iconEnd="next" onClick={onResume}>
            نكمل من وين وقفتي؟
          </Button>
        </Card>
      )}
      <p className="mb-3 text-muted">{WEEKLY_SCHEDULE_INTRO}</p>
      <div className="stagger-list space-y-3">
        {ordered.map((id) => (
          <Disclosure
            key={id}
            title={`${DAYS[id].ordinalAr} — ${DAYS[id].nameAr}${id === todayId ? ' (الجاي)' : ''}`}
            defaultOpen={id === todayId}
          >
            <DayHeader dayId={id} />
            <div className="mt-2">
              <Duration dayId={id} week={week} />
            </div>
            <ExerciseList dayId={id} week={week} saturdayArms={settings.saturdayArms && week >= 9} />
            {!active && (
              <Button
                size="lg"
                block
                className="mt-3"
                variant={id === todayId ? 'primary' : 'secondary'}
                iconEnd="next"
                onClick={() => void start(id)}
              >
                {id === 'D' ? 'ابدئي الكارديو' : `ابدئي ${DAYS[id].nameAr}`}
              </Button>
            )}
          </Disclosure>
        ))}
      </div>
      <Card className="mt-4 p-2">
        <RowLink duo="palm" tone="sun" title="تمرين البيت" subtitle="بدون أجهزة — للأيام اللي ما تروحين فيها النادي" onClick={onHome} />
        <RowLink icon="list" title="كل التمارين والبدائل" subtitle="الشرح، الأوزان، والأهداف" onClick={onLib} />
      </Card>
    </Screen>
  );
}

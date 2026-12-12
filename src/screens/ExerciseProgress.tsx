import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate, useParams } from 'react-router-dom';
import { LineChart } from '../components/Chart';
import { ExerciseMedia } from '../components/ExerciseMedia';
import { fmt } from '../components/Stepper';
import { Screen } from '../components/TabBar';
import { Badge, Card, IconButton, KgReps, Num, SectionTitle, Skeleton } from '../components/ui';
import { findExercise } from '../data/exercises';
import { db } from '../db/schema';
import { formatDayMonthAr } from '../logic/dates';
import { bestByDate } from '../logic/stats';
import { Targets } from './ExerciseDetail';

export default function ExerciseProgress() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const ex = findExercise(id);
  const sets = useLiveQuery(async () => (await db.sets.where('exerciseId').equals(id).toArray()).filter((s) => s.kind === 'work'), [id]);
  if (!ex) return <Screen title="ما لقينا التمرين" />;
  if (!sets) return <Skeleton className="m-4 h-64" />;
  const series = bestByDate(sets);
  const bySession = new Map<string, typeof sets>();
  for (const s of sets) bySession.set(s.sessionId, [...(bySession.get(s.sessionId) ?? []), s]);
  const sessions = [...bySession.values()]
    .map((ss) => ss.sort((a, b) => a.setIndex - b.setIndex))
    .sort((a, b) => b[0]!.timestamp - a[0]!.timestamp);
  const first = series[0]?.weight;
  const latest = series.at(-1)?.weight;

  return (
    <Screen>
      <div className="mt-2 flex items-center gap-2">
        <IconButton icon="back" label="رجوع" onClick={() => nav(-1)} />
        <h1 className="text-title">{ex.nameAr}</h1>
      </div>
      <ExerciseMedia id={ex.id} name={ex.illustration} className="mt-2 w-full rounded-xl" title={ex.nameAr} />
      {first !== undefined && latest !== undefined && latest > first && (
        <p className="mt-3 rounded-lg bg-success-bg p-3 font-semibold text-success">
          زدتي من <Num>{fmt(first)}</Num> إلى <Num>{fmt(latest)}</Num> كجم — قوتك زادت{' '}
          <Num>{Math.round(((latest - first) / first) * 100)}%</Num>
        </p>
      )}
      {series.length > 1 && (
        <Card className="mt-3">
          <h2 className="mb-1 text-heading">أعلى وزن بكل حصة</h2>
          <LineChart
            title={`أعلى وزن — ${ex.nameAr}`}
            unit="كجم"
            points={series.map((s) => ({ label: formatDayMonthAr(s.date), value: s.weight }))}
          />
        </Card>
      )}
      {ex.targets && (
        <>
          <SectionTitle>أهداف الخطة</SectionTitle>
          <Targets ex={ex} current={latest} />
        </>
      )}
      <SectionTitle>السجل</SectionTitle>
      {sessions.length === 0 ? (
        <p className="text-muted">ما فيه جولات للحين.</p>
      ) : (
        <ul className="space-y-2">
          {sessions.map((ss) => (
            <li key={ss[0]!.sessionId} className="rounded-xl bg-surface p-3 shadow-soft">
              <p className="font-semibold">{formatDayMonthAr(ss[0]!.date)}</p>
              <p className="flex flex-wrap gap-2 text-muted">
                {ss.map((s) => (
                  <span key={s.id} className="inline-flex items-center gap-1">
                    <KgReps kg={fmt(s.weight)} reps={s.reps} />
                    {s.isPR && <Badge tone="pink">رقم جديد</Badge>}
                  </span>
                ))}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Screen>
  );
}

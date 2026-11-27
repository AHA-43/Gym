import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate, useParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Illustration } from '../components/Illustration';
import { Badge, Button, Card, EmptyState, KgReps, Num, Skeleton, T } from '../components/ui';
import { DAYS } from '../data/days';
import { getExercise } from '../data/exercises';
import { db } from '../db/schema';
import { fmtKg } from '../logic/progression';
import { firstIncompleteBlock } from '../logic/sessionModel';

export default function Summary() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const data = useLiveQuery(async () => {
    const s = await db.sessions.get(id);
    if (!s) return null;
    const sets = (await db.sets.where('sessionId').equals(id).toArray()).filter((x) => x.kind === 'work');
    const exIds = [...new Set(sets.map((x) => x.exerciseId))];
    const firstTimes: string[] = [];
    for (const e of exIds) {
      const earlier = await db.sets
        .where('exerciseId')
        .equals(e)
        .filter((x) => x.kind === 'work' && x.sessionId !== id && x.timestamp < s.startedAt)
        .count();
      if (earlier === 0) firstTimes.push(e);
    }
    return { s, sets, firstTimes };
  }, [id]);

  if (data === undefined) return <Skeleton className="m-4 h-64" />;
  if (data === null)
    return (
      <main id="main" className="mx-auto max-w-xl p-4 pt-10">
        <EmptyState title="ما لقينا هالتمرين" action={<Button onClick={() => nav('/')}>رجوع لليوم</Button>} />
      </main>
    );

  const { s, sets, firstTimes } = data;
  const end = s.finishedAt ?? Date.now();
  const minutes = Math.max(1, Math.round((end - s.startedAt) / 60000));
  const prs = sets.filter((x) => x.isPR);
  const pending = s.status === 'active' ? firstIncompleteBlock(s, sets, s.blockIndex) : -1;
  const pendingCardio = pending >= 0 && s.blocks[pending]?.type === 'cardio';
  const post = DAYS[s.dayId].postCardio;
  const cardioDone = s.blocks.filter((b) => b.type === 'cardio' && b.done).reduce((a, b) => a + (b.type === 'cardio' ? (b.minutes ?? 0) : 0), 0);

  return (
    <main id="main" className="anim-screen safe-top mx-auto flex min-h-dvh max-w-xl flex-col px-4 pb-6">
      <div className="mt-8 text-center">
        <span className="gradient-tile anim-pop mx-auto inline-flex h-20 w-20 items-center justify-center rounded-full text-pink-ink">
          <Icon name="heart" size={40} />
        </span>
        <h1 className="mt-3 text-display">أحسنتي!</h1>
        <p className="text-muted">{DAYS[s.dayId].nameAr}</p>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-3 text-center">
        <Stat value={String(sets.length)} label="جولة" />
        <Stat value={String(minutes)} label="دقيقة" />
        <Stat value={String(prs.length)} label="رقم جديد" />
      </div>
      {cardioDone > 0 && (
        <p className="mt-3 text-center text-muted">
          + كارديو <Num>{cardioDone}</Num> د
        </p>
      )}

      {prs.length > 0 && (
        <Card className="mt-4">
          <h2 className="mb-2 flex items-center gap-2 text-heading">
            <Icon name="trophy" className="text-pink-ink" /> أرقامك الجديدة
          </h2>
          <ul className="space-y-1">
            {prs.map((p) => (
              <li key={p.id} className="flex justify-between gap-2">
                <span>{getExercise(p.exerciseId).nameAr}</span>
                <KgReps className="font-semibold" kg={fmtKg(p.weight)} reps={p.reps} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      {firstTimes.length > 0 && (
        <Card className="mt-4">
          <h2 className="mb-2 flex items-center gap-2 text-heading">
            <Icon name="star" className="text-blue-ink" /> أول مرة على جهاز جديد
          </h2>
          <ul className="flex flex-wrap gap-2">
            {firstTimes.map((e) => {
              const ex = getExercise(e);
              return (
                <li key={e} className="flex items-center gap-2 rounded-full bg-blue-100 py-1 pe-3 ps-1">
                  <Illustration name={ex.illustration} className="h-8 w-12 rounded-full" />
                  <Badge tone="blue" className="bg-transparent px-0">
                    {ex.nameAr}
                  </Badge>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <div className="flex-1" />
      <div className="safe-bottom mt-6 space-y-2">
        {pendingCardio ? (
          <>
            <Button size="lg" block iconEnd="next" onClick={() => nav('/cardio')}>
              <T>{`يلا الكارديو${post ? ` (${post.minutes} د)` : ''}`}</T>
            </Button>
            <Button variant="ghost" block onClick={() => nav('/')}>
              بعدين
            </Button>
          </>
        ) : (
          <Button size="lg" block onClick={() => nav('/')}>
            رجوع لليوم
          </Button>
        )}
      </div>
    </main>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-xl bg-white p-3 shadow-soft">
      <p className="num text-display">{value}</p>
      <p className="text-caption text-muted">{label}</p>
    </div>
  );
}

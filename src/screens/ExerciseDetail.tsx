import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate, useParams } from 'react-router-dom';
import { HowTo, SetupGuideView, VideoLink } from '../components/HowTo';
import { ExerciseInfoPanel } from '../components/ExerciseInfoPanel';
import { ExerciseMedia } from '../components/ExerciseMedia';
import { PhotoCaption } from '../components/PhotoCaption';
import { Screen } from '../components/TabBar';
import { Badge, Card, IconButton, Num, RowLink, SectionTitle, cx } from '../components/ui';
import { EXERCISES, alternativesOf, findExercise } from '../data/exercises';
import type { ExerciseDef } from '../data/types';
import { db } from '../db/schema';
import { fmtKg } from '../logic/progression';

export function Targets({ ex, current }: { ex: ExerciseDef; current?: number }) {
  if (!ex.targets) return null;
  const cells = [
    { label: 'البداية', value: ex.startDisplay ?? '—' },
    { label: 'أسبوع 4', value: ex.targets.w4 },
    { label: 'أسبوع 8', value: ex.targets.w8 },
    { label: 'أسبوع 12', value: ex.targets.w12 },
  ];
  return (
    <div>
      <div className="grid grid-cols-4 gap-2">
        {cells.map((c, i) => (
          <div
            key={c.label}
            className={cx('rounded-lg p-2 text-center', i === 3 ? 'bg-pink-100' : i === 0 ? 'bg-blue-100' : 'bg-surface shadow-soft')}
          >
            <p className="num font-bold">{c.value}</p>
            <p className="text-caption text-muted">{c.label}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-caption text-muted">
        الأوزان بالكجم · الزيادة: <Num>+{ex.stepKg}</Num> كجم
        {current !== undefined && (
          <>
            {' '}
            · وزنك الحين <Num className="font-semibold text-navy">{fmtKg(current)}</Num> كجم
          </>
        )}
      </p>
    </div>
  );
}

export default function ExerciseDetail() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const ex = findExercise(id);
  const ms = useLiveQuery(() => db.machineSettings.get(id), [id]);
  if (!ex) return <Screen title="ما لقينا التمرين" />;
  const alts = alternativesOf(ex);
  const mainFor = EXERCISES.filter((e) => alternativesOf(e).some((a) => a.id === ex.id));
  return (
    <Screen>
      <div className="mt-2 flex items-center gap-2">
        <IconButton icon="back" label="رجوع" onClick={() => nav(-1)} />
        <div className="min-w-0">
          <h1 className="text-title">{ex.nameAr}</h1>
          <p className="text-caption text-muted" lang="en" dir="ltr" style={{ textAlign: 'right' }}>
            {ex.nameEn}
          </p>
        </div>
      </div>
      <ExerciseMedia
        id={ex.id}
        name={ex.illustration}
        className="mt-2 w-full rounded-xl"
        title={`رسمة متحركة: ${ex.nameAr}`}
        animate
        muscles
      />
      <PhotoCaption id={ex.id} />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Badge>{ex.muscles}</Badge>
        {ex.kind === 'alternative' && <Badge tone="warning">بديل</Badge>}
        <VideoLink ex={ex} compact />
      </div>
      <ExerciseInfoPanel id={ex.id} />
      {ms && (ms.seat || ms.pad || ms.note) && (
        <Card className="mt-3 bg-blue-100">
          <p className="font-semibold text-blue-ink">إعدادات جهازك</p>
          <p>{[ms.seat && `المقعد ${ms.seat}`, ms.pad && `الوسادة ${ms.pad}`, ms.note].filter(Boolean).join(' · ')}</p>
        </Card>
      )}
      <SectionTitle>ضبط الجهاز والجلسة</SectionTitle>
      <SetupGuideView ex={ex} />
      <SectionTitle>طريقة الأداء</SectionTitle>
      <Card>
        <HowTo ex={ex} />
      </Card>
      {ex.targets && (
        <>
          <SectionTitle>الوزن</SectionTitle>
          <Targets ex={ex} />
        </>
      )}
      {alts.length > 0 && (
        <>
          <SectionTitle>الجهاز مشغول؟ البدائل</SectionTitle>
          <Card className="p-2">
            {alts.map((a, i) => (
              <RowLink
                key={a.id}
                title={a.nameAr}
                subtitle={i === 0 ? (ex.alternativeNote ?? a.nameEn) : a.nameEn}
                onClick={() => nav(`/more/exercises/${a.id}`)}
              />
            ))}
          </Card>
        </>
      )}
      {mainFor.length > 0 && (
        <>
          <SectionTitle>بديل لـ</SectionTitle>
          <Card className="p-2">
            {mainFor.map((m) => (
              <RowLink key={m.id} title={m.nameAr} onClick={() => nav(`/more/exercises/${m.id}`)} />
            ))}
          </Card>
        </>
      )}
      {ex.addedContent && <p className="mt-3 text-caption text-muted">خطوات هالتمرين مضافة من المدربة (الملف فيه الاسم بس).</p>}
    </Screen>
  );
}

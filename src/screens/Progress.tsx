import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BottomSheet } from '../components/BottomSheet';
import { LineChart, Sparkline } from '../components/Chart';
import { Icon } from '../components/Icon';
import { ExerciseMedia } from '../components/ExerciseMedia';
import { Stepper, fmt } from '../components/Stepper';
import { Screen } from '../components/TabBar';
import { useToast } from '../components/Toast';
import { DuoIcon } from '../components/DuoIcon';
import {
  Badge,
  Button,
  Callout,
  Card,
  CheckRow,
  EmptyState,
  KgReps,
  Num,
  RowLink,
  SectionTitle,
  SegmentedControl,
  Skeleton,
  T,
} from '../components/ui';
import { getExercise } from '../data/exercises';
import { INBODY_CONDITIONS, INBODY_SCAN } from '../data/inbody';
import { deleteInBody, deleteMeasurement, saveInBody, saveMeasurement } from '../db/repo';
import { db, type InBodyScan, type Measurement } from '../db/schema';
import { useToday } from '../hooks/useApp';
import { checkBodyChange } from '../logic/plausibility';
import { formatDayMonthAr, weekdayOf } from '../logic/dates';
import { cycleStatus } from '../logic/cycle';
import { bestByDate, percentChange, strengthMessages, type LoggedSet } from '../logic/stats';
import { AchievementTile } from '../components/motivation';
import { ProgressPhotos } from '../components/Photos';
import { WeeklyRecap } from '../components/WeeklyRecap';
import { weekStartMonday } from '../logic/dates';
import { useAchievements } from '../hooks/useAchievements';
import { useProgram, useSettings } from '../hooks/useApp';

type Tab = 'strength' | 'body' | 'badges';

export default function Progress() {
  const [params, setParams] = useSearchParams();
  const q = params.get('tab');
  const tab: Tab = q === 'body' || q === 'badges' ? q : 'strength';
  return (
    <Screen title="التقدم">
      <SegmentedControl<Tab>
        label="نوع التقدم"
        value={tab}
        onChange={(t) => setParams(t === 'strength' ? {} : { tab: t }, { replace: true })}
        options={[
          { value: 'strength', label: 'القوة' },
          { value: 'body', label: 'الجسم' },
          { value: 'badges', label: 'الإنجازات' },
        ]}
      />
      <div className="mt-4">{tab === 'strength' ? <Strength /> : tab === 'body' ? <Body /> : <Badges />}</div>
    </Screen>
  );
}

function Strength() {
  const nav = useNavigate();
  const today = useToday();
  const data = useLiveQuery(async () => {
    const sets = (await db.sets.toArray()).filter((s) => s.kind === 'work');
    return sets.map<LoggedSet & { isPR?: boolean; sessionId: string }>((s) => ({
      exerciseId: s.exerciseId,
      weight: s.weight,
      reps: s.reps,
      date: s.date,
      isPR: s.isPR,
      sessionId: s.sessionId,
    }));
  }, []);
  if (!data) return <Skeleton className="h-64" />;
  if (data.length === 0)
    return (
      <EmptyState
        icon="chart"
        title="هنا بتشوفين قوتك تزيد"
        body="أول ما تسجلين جولاتك، نرسم لك كل جهاز أسبوع بعد أسبوع."
        action={
          <Button onClick={() => nav('/')} iconEnd="next">
            روحي لتمرين اليوم
          </Button>
        }
      />
    );

  const msgs = strengthMessages(data);
  const ids = [...new Set(data.map((d) => d.exerciseId))];
  const prCount = data.filter((d) => d.isPR).length;
  const sessions = new Set(data.map((d) => d.sessionId)).size;

  return (
    <>
      <div className="mb-3">
        <WeeklyRecap weekStart={weekStartMonday(today)} title="هالأسبوع" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Card className="text-center">
          <p className="num text-display">{sessions}</p>
          <p className="text-caption text-muted">حصة من البداية</p>
        </Card>
        <Card className="text-center">
          <p className="num text-display">{prCount}</p>
          <p className="text-caption text-muted">رقم جديد من البداية</p>
        </Card>
      </div>
      {msgs.length > 0 && (
        <Card className="mt-3 gradient-tile">
          <ul className="space-y-1">
            {msgs.slice(0, 3).map((m) => (
              <li key={m.labelAr} className="flex items-center gap-2 font-semibold">
                <DuoIcon name="sparkle" tone="sun" size={22} className="text-navy" />
                <T>{m.textAr}</T>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <SectionTitle duo="dumbbell">كل جهاز</SectionTitle>
      <ul className="stagger-list space-y-2">
        {ids.map((id) => {
          const ex = getExercise(id);
          const series = bestByDate(data.filter((d) => d.exerciseId === id));
          const best = series.reduce((a, b) => (b.weight > a.weight || (b.weight === a.weight && b.reps > a.reps) ? b : a));
          const gain = series.length > 1 ? percentChange(series[0]!.weight, best.weight) : 0;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => nav(`/progress/exercise/${id}`)}
                className="pressable flex min-h-tap-lg w-full items-center gap-3 rounded-xl bg-surface p-3 text-start shadow-soft"
              >
                <ExerciseMedia id={ex.id} name={ex.illustration} className="h-12 w-16 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{ex.nameAr}</span>
                  <span className="block text-caption text-muted">
                    أفضل جولة: <KgReps kg={fmt(best.weight)} reps={best.reps} />
                  </span>
                </span>
                <span className="flex flex-col items-end gap-1">
                  <Sparkline values={series.map((s) => s.weight)} label={`تطور ${ex.nameAr}`} />
                  {gain > 0 && (
                    <Badge tone="success" icon="up">
                      <Num>{`${gain}%`}</Num>
                    </Badge>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Body() {
  const nav = useNavigate();
  const toast = useToast();
  const today = useToday();
  const [sheet, setSheet] = useState<'none' | 'measure' | 'inbody'>('none');
  const data = useLiveQuery(async () => ({
    m: await db.measurements.orderBy('date').toArray(),
    scans: await db.inbody.orderBy('date').toArray(),
  }));
  if (!data) return <Skeleton className="h-64" />;
  const { m, scans } = data;
  const waist = m.filter((x) => x.waistCm !== undefined);
  const firstW = waist[0]?.waistCm;
  const lastW = waist.at(-1)?.waistCm;
  const last = m.at(-1);
  const isSunday = weekdayOf(today) === 0;

  return (
    <>
      <Card>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-heading">
              <DuoIcon name="tape" size={26} className="text-navy" />
              محيط الخصر
            </h2>
            <p className="text-caption text-muted">عند السرة، كل أحد الصبح</p>
          </div>
          {isSunday && <Badge tone="pink">اليوم يوم القياس</Badge>}
        </div>
        {lastW !== undefined ? (
          <>
            <p className="mt-2">
              <Num className="text-display">{fmt(lastW)}</Num> سم
              {firstW !== undefined && waist.length > 1 && (
                <span className="ms-2 font-semibold text-success">
                  {lastW <= firstW ? (
                    <>
                      <Num>−{fmt(firstW - lastW)}</Num> سم من البداية
                    </>
                  ) : (
                    'كمّلي، الخصر يحتاج وقت'
                  )}
                </span>
              )}
            </p>
            {waist.length > 1 && (
              <LineChart title="محيط الخصر" unit="سم" points={waist.map((w) => ({ label: formatDayMonthAr(w.date), value: w.waistCm! }))} />
            )}
          </>
        ) : (
          <p className="mt-2 text-muted">ما فيه قياس للحين. أول قياس هو نقطة البداية.</p>
        )}
        {last && (last.armCm || last.hipsCm) && (
          <div className="mt-2 flex gap-4 text-muted">
            {last.armCm && (
              <span>
                الذراع <Num className="font-semibold text-navy">{fmt(last.armCm)}</Num> سم
              </span>
            )}
            {last.hipsCm && (
              <span>
                الأرداف <Num className="font-semibold text-navy">{fmt(last.hipsCm)}</Num> سم
              </span>
            )}
          </div>
        )}
        <Button variant="secondary" block className="mt-3" icon="ruler" onClick={() => setSheet('measure')}>
          أضيفي قياس
        </Button>
        {m.length > 0 && (
          <ul className="mt-3 divide-y divide-line text-caption">
            {[...m]
              .reverse()
              .slice(0, 6)
              .map((x) => (
                <li key={x.id} className="flex items-center justify-between gap-2 py-1">
                  <span>{formatDayMonthAr(x.date)}</span>
                  <span className="text-muted">
                    {x.waistCm !== undefined && (
                      <>
                        خصر <Num>{fmt(x.waistCm)}</Num>{' '}
                      </>
                    )}
                    {x.armCm !== undefined && (
                      <>
                        · ذراع <Num>{fmt(x.armCm)}</Num>{' '}
                      </>
                    )}
                    {x.hipsCm !== undefined && (
                      <>
                        · أرداف <Num>{fmt(x.hipsCm)}</Num>
                      </>
                    )}
                  </span>
                  <button
                    type="button"
                    className="pressable min-h-tap min-w-tap rounded-full text-muted"
                    aria-label={`احذفي قياس ${formatDayMonthAr(x.date)}`}
                    onClick={() => {
                      void deleteMeasurement(x.id);
                      toast({ message: 'حذفنا القياس', actionLabel: 'تراجعي', onAction: () => void saveMeasurement(x) });
                    }}
                  >
                    <Icon name="trash" size={18} className="mx-auto" />
                  </button>
                </li>
              ))}
          </ul>
        )}
      </Card>

      <SectionTitle duo="scale" tone="blue">
        فحوصات InBody
      </SectionTitle>
      <p className="mb-2 text-muted">في أسبوع 1 و6 و12. الأهم نسبة الدهون والعضل، مو الوزن.</p>
      <InBodyTrend scans={scans} />
      <ul className="stagger-list space-y-2">
        {[...scans].reverse().map((s) => (
          <ScanCard
            key={s.id}
            s={s}
            onDelete={() => {
              void deleteInBody(s.id);
              toast({ message: 'حذفنا الفحص', actionLabel: 'تراجعي', onAction: () => void saveInBody(s) });
            }}
          />
        ))}
      </ul>
      <Button variant="secondary" block className="mt-3" icon="plus" onClick={() => setSheet('inbody')}>
        أضيفي فحص جديد
      </Button>
      <Card className="mt-3 p-2">
        <RowLink icon="star" title="الأهداف والتغيير المتوقع" subtitle="أسبوع 6 وأسبوع 12" onClick={() => nav('/more/info/goals')} />
      </Card>
      <div className="mt-3">
        <ProgressPhotos today={today} />
      </div>

      <MeasureSheet open={sheet === 'measure'} onClose={() => setSheet('none')} last={last} today={today} />
      <InBodySheet open={sheet === 'inbody'} onClose={() => setSheet('none')} last={scans.at(-1)} today={today} />
    </>
  );
}

const TREND = {
  fat: { label: 'الدهون %', unit: '%', pick: (s: InBodyScan) => s.fatPct, good: 'down' },
  muscle: { label: 'العضل كجم', unit: 'كجم', pick: (s: InBodyScan) => s.muscleKg, good: 'up' },
  weight: { label: 'الوزن', unit: 'كجم', pick: (s: InBodyScan) => s.weightKg, good: 'none' },
} as const;

/** Trend line across InBody scans (needs 2+ values for the chosen metric). */
function InBodyTrend({ scans }: { scans: InBodyScan[] }) {
  const [k, setK] = useState<keyof typeof TREND>('fat');
  const t = TREND[k];
  const pts = scans.filter((s) => t.pick(s) !== undefined).map((s) => ({ label: formatDayMonthAr(s.date), value: t.pick(s)! }));
  if (scans.length < 2) return null;
  const first = pts[0]?.value;
  const last = pts.at(-1)?.value;
  const diff = first !== undefined && last !== undefined ? Math.round((last - first) * 10) / 10 : 0;
  const good = t.good === 'none' ? true : t.good === 'down' ? diff <= 0 : diff >= 0;
  return (
    <Card className="mb-3">
      <SegmentedControl
        label="المؤشر"
        value={k}
        onChange={setK}
        options={(Object.keys(TREND) as (keyof typeof TREND)[]).map((x) => ({ value: x, label: TREND[x].label }))}
      />
      {pts.length >= 2 ? (
        <>
          <p className="mt-2">
            <Num className="text-display">{fmt(last!)}</Num> {t.unit}
            <span className={good ? 'ms-2 font-semibold text-success' : 'ms-2 font-semibold text-muted'}>
              <Num>{diff > 0 ? `+${fmt(diff)}` : diff < 0 ? `−${fmt(Math.abs(diff))}` : '0'}</Num> من البداية
            </span>
          </p>
          <LineChart title={t.label} unit={t.unit} points={pts} />
          {scans[0]?.approximate && (
            <p className="text-caption text-muted">الفحص الأول تقريبي (الطول كان غلط)، فلا تقارنين نفسك فيه بدقة.</p>
          )}
        </>
      ) : (
        <p className="mt-2 text-muted">نحتاج فحصين فيهم هالمؤشر عشان نرسم الخط.</p>
      )}
    </Card>
  );
}

function ScanCard({ s, onDelete }: { s: InBodyScan; onDelete: () => void }) {
  const rows = [
    { l: 'نسبة الدهون', v: s.fatPct, u: '%' },
    { l: 'كتلة العضل', v: s.muscleKg, u: 'كجم' },
    { l: 'الدهون الحشوية', v: s.visceral, u: '' },
    { l: 'الوزن', v: s.weightKg, u: 'كجم' },
  ];
  return (
    <li className="rounded-xl bg-surface p-3 shadow-soft">
      <div className="flex items-center gap-2">
        <p className="flex-1 font-semibold">{formatDayMonthAr(s.date)}</p>
        {s.approximate && <Badge tone="warning">تقريبي — الطول كان خطأ</Badge>}
        <button type="button" onClick={onDelete} className="pressable min-h-tap min-w-tap rounded-full text-muted" aria-label="احذفي الفحص">
          <Icon name="trash" size={18} className="mx-auto" />
        </button>
      </div>
      <dl className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1">
        {rows.map((r) =>
          r.v === undefined ? null : (
            <div key={r.l} className="flex justify-between gap-2">
              <dt className="text-caption text-muted">{r.l}</dt>
              <dd className="m-0 font-semibold">
                <Num>{fmt(r.v)}</Num>
                {r.u && <span className="text-caption text-muted"> {r.u}</span>}
              </dd>
            </div>
          ),
        )}
      </dl>
    </li>
  );
}

function MeasureSheet({ open, onClose, last, today }: { open: boolean; onClose: () => void; last?: Measurement; today: string }) {
  const toast = useToast();
  const [waist, setWaist] = useState(80);
  const [arm, setArm] = useState(30);
  const [hips, setHips] = useState(100);
  const [use, setUse] = useState({ arm: false, hips: false });
  const [warn, setWarn] = useState<string[]>([]);
  useEffect(() => setWarn([]), [waist, arm, hips, use]);
  useEffect(() => {
    if (!open) return;
    setWaist(last?.waistCm ?? 80);
    setArm(last?.armCm ?? 30);
    setHips(last?.hipsCm ?? 100);
    setUse({ arm: !!last?.armCm, hips: !!last?.hipsCm });
  }, [open, last]);
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="قياس جديد"
      footer={
        <Button
          block
          size="lg"
          icon="check"
          onClick={() => {
            if (warn.length === 0) {
              const issues = [
                checkBodyChange('waist', waist, last?.waistCm),
                ...(use.arm ? [checkBodyChange('arm', arm, last?.armCm)] : []),
                ...(use.hips ? [checkBodyChange('hips', hips, last?.hipsCm)] : []),
              ].flatMap((c) => (c.ok ? [] : [c.messageAr]));
              if (issues.length) {
                setWarn(issues);
                return;
              }
            }
            void saveMeasurement({
              date: today,
              waistCm: waist,
              armCm: use.arm ? arm : undefined,
              hipsCm: use.hips ? hips : undefined,
            }).then((rec) => toast({ message: 'حفظنا القياس', actionLabel: 'تراجعي', onAction: () => void deleteMeasurement(rec.id) }));
            onClose();
          }}
        >
          {warn.length ? 'احفظي مع ذلك' : 'احفظي'}
        </Button>
      }
    >
      {warn.length > 0 && (
        <div role="alert" className="mb-3 rounded-xl bg-warning-bg p-3 text-warning">
          {warn.map((w) => (
            <p key={w}>{w}</p>
          ))}
        </div>
      )}
      <div className="space-y-3">
        <Stepper label="الخصر (عند السرة)" unit="سم" value={waist} onChange={setWaist} step={0.5} min={40} max={200} size="md" />
        <CheckRow label="أضيفي محيط الذراع" checked={use.arm} onChange={(v) => setUse({ ...use, arm: v })} />
        {use.arm && <Stepper label="الذراع" unit="سم" value={arm} onChange={setArm} step={0.5} min={15} max={80} size="md" />}
        <CheckRow label="أضيفي محيط الأرداف" checked={use.hips} onChange={(v) => setUse({ ...use, hips: v })} />
        {use.hips && <Stepper label="الأرداف" unit="سم" value={hips} onChange={setHips} step={0.5} min={50} max={200} size="md" />}
      </div>
    </BottomSheet>
  );
}

function InBodySheet({ open, onClose, last, today }: { open: boolean; onClose: () => void; last?: InBodyScan; today: string }) {
  const toast = useToast();
  const [checks, setChecks] = useState<boolean[]>([]);
  const onPeriod = useLiveQuery(async () => {
    const st = await db.settings.get('app');
    return !!st?.cycleTracking && cycleStatus(await db.periods.toArray(), today).onPeriod;
  }, [today]);
  const [fat, setFat] = useState(40);
  const [muscle, setMuscle] = useState(19);
  const [visceral, setVisceral] = useState(13);
  const [weight, setWeight] = useState(60);
  const [warn, setWarn] = useState<string[]>([]);
  useEffect(() => setWarn([]), [fat, muscle, visceral, weight]);
  useEffect(() => {
    if (!open) return;
    setChecks(INBODY_CONDITIONS.map(() => false));
    setFat(last?.fatPct ?? 40);
    setMuscle(last?.muscleKg ?? 19);
    setVisceral(last?.visceral ?? 13);
    setWeight(last?.weightKg ?? 60);
  }, [open, last]);
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="فحص InBody جديد"
      footer={
        <Button
          block
          size="lg"
          icon="check"
          onClick={() => {
            if (warn.length === 0) {
              const issues = [
                checkBodyChange('fat', fat, last?.fatPct),
                checkBodyChange('muscle', muscle, last?.muscleKg),
                checkBodyChange('visceral', visceral, last?.visceral),
                checkBodyChange('weight', weight, last?.weightKg),
              ].flatMap((c) => (c.ok ? [] : [c.messageAr]));
              if (issues.length) {
                setWarn(issues);
                return;
              }
            }
            void saveInBody({ date: today, fatPct: fat, muscleKg: muscle, visceral, weightKg: weight }).then((rec) =>
              toast({ message: 'حفظنا الفحص', actionLabel: 'تراجعي', onAction: () => void deleteInBody(rec.id) }),
            );
            onClose();
          }}
        >
          {warn.length ? 'احفظي مع ذلك' : 'احفظي'}
        </Button>
      }
    >
      {onPeriod && (
        <Callout as="p" tone="pink" className="mb-3 font-semibold text-pink-ink">
          🌸 انتي في أيام الدورة — الأفضل تأجلين الفحص لين تخلص (من شروط الفحص)، عشان الأرقام تكون دقيقة.
        </Callout>
      )}
      {warn.length > 0 && (
        <div role="alert" className="mb-3 rounded-xl bg-warning-bg p-3 text-warning">
          {warn.map((w) => (
            <p key={w}>{w}</p>
          ))}
        </div>
      )}
      <p className="mb-1 font-semibold">قبل الفحص (عشان المقارنة تكون عادلة):</p>
      <div className="rounded-xl bg-surface shadow-soft">
        {INBODY_CONDITIONS.map((c, i) => (
          <CheckRow key={c} label={c} checked={!!checks[i]} onChange={(v) => setChecks(checks.map((x, k) => (k === i ? v : x)))} />
        ))}
      </div>
      <p className="mt-1 text-caption text-muted">
        <T>{INBODY_SCAN.heightNote.split('.')[0] + '.'}</T>
      </p>
      <div className="mt-3 space-y-3">
        <Stepper label="نسبة الدهون" unit="%" value={fat} onChange={setFat} step={0.1} min={5} max={70} size="md" />
        <Stepper label="كتلة العضل" unit="كجم" value={muscle} onChange={setMuscle} step={0.1} min={5} max={60} size="md" />
        <Stepper label="الدهون الحشوية" value={visceral} onChange={setVisceral} step={1} min={1} max={30} size="md" />
        <Stepper label="الوزن" unit="كجم" value={weight} onChange={setWeight} step={0.1} min={30} max={200} size="md" />
      </div>
    </BottomSheet>
  );
}

function Badges() {
  const today = useToday();
  const settings = useSettings();
  const prog = useProgram(settings, today);
  const ach = useAchievements(prog?.week ?? 1);
  if (!ach) return <Skeleton className="h-64" />;
  const done = ach.list.filter((x) => x.unlocked);
  const todo = ach.list.filter((x) => !x.unlocked).sort((a, b) => b.current / b.target - a.current / a.target);
  return (
    <>
      <Card className="hero-glow text-center">
        <p className="num text-display">
          {done.length}/{ach.list.length}
        </p>
        <p className="font-semibold">إنجازاتك</p>
        <p className="text-caption text-muted">كل إنجاز يحتفل بجهدك — مو بالكمال.</p>
      </Card>
      {done.length > 0 && (
        <>
          <SectionTitle duo="trophy" tone="sun">
            حققتيها
          </SectionTitle>
          <ul className="grid grid-cols-2 gap-3">
            {done.map((x) => (
              <li key={x.a.id}>
                <AchievementTile a={x.a} unlocked current={x.current} target={x.target} />
              </li>
            ))}
          </ul>
        </>
      )}
      <SectionTitle duo="target" tone="blue">
        الجاية
      </SectionTitle>
      <ul className="grid grid-cols-2 gap-3">
        {todo.map((x) => (
          <li key={x.a.id}>
            <AchievementTile a={x.a} unlocked={false} current={x.current} target={x.target} />
          </li>
        ))}
      </ul>
    </>
  );
}

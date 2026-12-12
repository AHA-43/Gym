import type { ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DayLetter } from '../components/DayPreview';
import { Icon } from '../components/Icon';
import { DuoIcon, DuoTile, type DuoName } from '../components/DuoIcon';
import { ExerciseMedia } from '../components/ExerciseMedia';
import { Screen } from '../components/TabBar';
import { Badge, Card, IconButton, Num, SectionTitle, T, cx } from '../components/ui';
import { DAYS, SESSION_SHAPE, SESSION_TOTAL_MINUTES } from '../data/days';
import { alternativesOf, getExercise } from '../data/exercises';
import {
  APP_GUIDE,
  DISCLAIMER,
  EIGHT_STEPS,
  GIRL_TIPS,
  GYM_BAG,
  OVERVIEW,
  STOP_SIGNS,
  TIPS,
  WEEKLY_SCHEDULE_INTRO,
  WHY_EXERCISES,
} from '../data/guide';
import { useState } from 'react';
import { CheckRow } from '../components/ui';
import { GOALS, INBODY_CONDITIONS, INBODY_SCAN } from '../data/inbody';
import { HAND_PORTIONS, HOME_FOOD, MEAL_DAYS, NUTRITION, SUBSTITUTIONS } from '../data/nutrition';
import { BUSY_MACHINE_INTRO, CARDIO_DAY, PHASES, PHASES_INTRO, WARMUP, WEIGHT_RULES } from '../data/program';
import { FOR_YOU_PAGES, INFO_PAGES } from './More';

const MACRO_ICON: Record<string, DuoName> = {
  protein: 'protein',
  carbs: 'bread',
  fat: 'avocado',
  بروتين: 'protein',
  دهون: 'avocado',
  كارب: 'bread',
  خضار: 'leaf',
};

function mealIcon(name: string): DuoName {
  if (name.includes('فطور')) return 'egg';
  if (name.includes('سناك')) return 'apple';
  if (name.includes('قبل التمرين')) return 'banana';
  if (name.includes('مشروب')) return 'cup';
  if (name.includes('تحلية')) return 'gift';
  if (name.includes('العشاء')) return 'moonStars';
  return 'bowl';
}

const P = ({ children, className }: { children: string; className?: string }) => (
  <p className={className}>
    <T>{children}</T>
  </p>
);

function Box({ title, children, tone, duo }: { title?: string; children: ReactNode; tone?: 'blue' | 'pink'; duo?: DuoName }) {
  return (
    <Card className={cx('mt-3', tone === 'blue' && 'bg-blue-100', tone === 'pink' && 'bg-pink-100')}>
      {title && (
        <h2 className="mb-2 flex items-center gap-2 text-heading">
          {duo && <DuoTile name={duo} size="sm" tone={tone === 'pink' ? 'blue' : 'pink'} />}
          {title}
        </h2>
      )}
      {children}
    </Card>
  );
}

function BagChecklist() {
  const key = 'khotati-bag';
  const [done, setDone] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? '[]') as string[];
    } catch {
      return [];
    }
  });
  const toggle = (item: string) => {
    const next = done.includes(item) ? done.filter((d) => d !== item) : [...done, item];
    setDone(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };
  const all = done.length === GYM_BAG.length;
  return (
    <>
      <p className="text-muted">علّمي اللي حطيتيه، وتقدرين تبدين من جديد كل مرة.</p>
      <Card className="mt-3 p-1">
        {GYM_BAG.map((i) => (
          <CheckRow
            key={i.label}
            label={i.label}
            duo={i.icon}
            tone="blue"
            checked={done.includes(i.label)}
            onChange={() => toggle(i.label)}
          />
        ))}
      </Card>
      {all && (
        <p className="anim-cheer mt-3 rounded-xl bg-success-bg p-3 text-center font-semibold text-success">
          شنطتك جاهزة! يلا على النادي 💪
        </p>
      )}
      {done.length > 0 && (
        <button
          type="button"
          className="mt-3 min-h-tap w-full rounded-lg text-blue-ink underline"
          onClick={() => {
            setDone([]);
            try {
              localStorage.removeItem(key);
            } catch {
              /* ignore */
            }
          }}
        >
          ابدئي من جديد
        </button>
      )}
    </>
  );
}

const PAGES: Record<string, () => ReactNode> = {
  guide: () => (
    <>
      <p className="text-muted">هلا! هذا تطبيقك في النادي. يقولك كل يوم وش تسوين، على أي جهاز، وبأي وزن — وكيف تسوينه صح.</p>
      {APP_GUIDE.map((g) => (
        <Box key={g.title} title={g.title} duo={g.icon}>
          <ol className="list-decimal space-y-1 ps-5">
            {g.points.map((pt) => (
              <li key={pt}>
                <T>{pt}</T>
              </li>
            ))}
          </ol>
        </Box>
      ))}
      <Box tone="pink">
        <p className="font-semibold">مهم: لو حسيتي بألم حاد بالمفاصل، أو دوخة، أو ضيق تنفس غير طبيعي — وقفي فورًا.</p>
      </Box>
    </>
  ),
  bag: () => <BagChecklist />,
  girls: () => (
    <>
      {GIRL_TIPS.map((t) => (
        <Box key={t.title} title={t.title} duo={t.icon}>
          <P>{t.body}</P>
        </Box>
      ))}
    </>
  ),
  inbody: () => (
    <>
      <p className="text-muted">
        فحص {INBODY_SCAN.dateAr} · العمر <Num>{INBODY_SCAN.age}</Num> · الوزن <Num>{INBODY_SCAN.weightKg}</Num> كجم
      </p>
      <ul className="mt-3 grid grid-cols-2 gap-3">
        {INBODY_SCAN.metrics.map((m) => (
          <li key={m.key} className="rounded-xl bg-surface p-3 shadow-soft">
            <p className="text-caption text-muted">{m.labelAr}</p>
            <p>
              <Num className="text-title">{m.value}</Num> <span className="text-caption text-muted">{m.unit}</span>
            </p>
            <Badge tone={m.status === 'طبيعي' ? 'success' : 'warning'}>{m.status}</Badge>
            <p className="mt-1 text-caption text-muted">
              <T>{m.normal}</T>
            </p>
          </li>
        ))}
      </ul>
      <Box title="ملاحظة عن الطول" tone="pink">
        <P>{INBODY_SCAN.heightNote}</P>
      </Box>
      <Box title="وش تقول النتيجة؟">
        <P>{INBODY_SCAN.summary}</P>
      </Box>
      <Box title="توزيع العضل (مقارنة بالطبيعي)">
        <DistTable rows={INBODY_SCAN.muscleDistribution} />
      </Box>
      <Box title="توزيع الدهون (مقارنة بالطبيعي)">
        <DistTable rows={INBODY_SCAN.fatDistribution} />
      </Box>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Card>
          <p className="text-caption text-muted" dir="ltr" style={{ textAlign: 'right' }}>
            {INBODY_SCAN.score.labelAr}
          </p>
          <Num className="text-title">{INBODY_SCAN.score.value}</Num>
          <p className="text-caption text-muted">{INBODY_SCAN.score.note}</p>
        </Card>
        <Card>
          <p className="text-caption text-muted">
            {INBODY_SCAN.bmr.labelAr} (<span dir="ltr">{INBODY_SCAN.bmr.sub}</span>)
          </p>
          <p className="text-title">
            <T>{INBODY_SCAN.bmr.value}</T>
          </p>
          <p className="text-caption text-muted">{INBODY_SCAN.bmr.note}</p>
        </Card>
      </div>
      <Box title="الخلاصة" tone="blue">
        <P>{INBODY_SCAN.conclusion}</P>
      </Box>
      <Box title="شروط الفحص">
        <ul className="list-disc space-y-1 ps-5">
          {INBODY_CONDITIONS.map((c) => (
            <li key={c}>
              <T>{c}</T>
            </li>
          ))}
        </ul>
      </Box>
    </>
  ),
  goals: () => (
    <>
      <P className="text-muted">{GOALS.intro}</P>
      <div
        className="snap-x-row mt-3 overflow-x-auto rounded-xl bg-surface p-2 shadow-soft"
        tabIndex={0}
        role="region"
        aria-label="جدول الأهداف"
      >
        <table className="w-full text-start">
          <caption className="sr-only">الأهداف المتوقعة</caption>
          <thead>
            <tr className="text-caption text-muted">
              <th scope="col" className="p-2 text-start">
                المقياس
              </th>
              <th scope="col" className="p-2">
                الحين
              </th>
              <th scope="col" className="p-2">
                أسبوع 6
              </th>
              <th scope="col" className="p-2">
                أسبوع 12
              </th>
            </tr>
          </thead>
          <tbody>
            {GOALS.rows.map((r) => (
              <tr key={r.labelAr} className="border-t border-line">
                <th scope="row" className="p-2 text-start font-semibold">
                  {r.labelAr}
                </th>
                <td className="p-2 text-center">
                  <T>{r.now}</T>
                </td>
                <td className="p-2 text-center">
                  <T>{r.w6}</T>
                </td>
                <td className="p-2 text-center font-semibold text-pink-ink">
                  <T>{r.w12}</T>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {GOALS.notes.map((n) => (
        <Box key={n.title} title={n.title}>
          <P>{n.body}</P>
        </Box>
      ))}
    </>
  ),
  phases: () => (
    <>
      <P className="text-muted">{PHASES_INTRO}</P>
      {PHASES.map((ph) => (
        <Box key={ph.id}>
          <div className="flex items-center gap-3">
            <span className="num inline-flex h-10 w-10 items-center justify-center rounded-full bg-pink-100 font-bold text-pink-ink">
              {ph.id}
            </span>
            <div>
              <h2 className="text-heading">{ph.nameAr}</h2>
              <p className="text-caption text-muted">
                الأسابيع <Num>{`${ph.weeks[0]}–${ph.weeks[1]}`}</Num>
              </p>
            </div>
          </div>
          <ul className="mt-2 list-disc space-y-1 ps-5">
            {ph.points.map((x) => (
              <li key={x}>
                <T>{x}</T>
              </li>
            ))}
          </ul>
          <p className="mt-2 flex items-center gap-2 rounded-lg bg-blue-100 p-2 font-semibold text-blue-ink">
            <Icon name="ruler" size={18} /> <T>{ph.checkpoint}</T>
          </p>
        </Box>
      ))}
    </>
  ),
  week: () => (
    <>
      <P className="text-muted">{WEEKLY_SCHEDULE_INTRO}</P>
      <ul className="mt-3 space-y-2">
        {(['A', 'B', 'C', 'D'] as const).map((d) => (
          <li key={d} className="flex items-center gap-3 rounded-xl bg-surface p-3 shadow-soft">
            <DayLetter id={d} />
            <div>
              <p className="font-semibold">{DAYS[d].ordinalAr}</p>
              <p className="text-caption text-muted">{DAYS[d].nameAr}</p>
            </div>
          </li>
        ))}
      </ul>
      <Box title={`شكل كل حصة (${SESSION_TOTAL_MINUTES} دقيقة)`}>
        <ol className="grid grid-cols-4 gap-2 text-center">
          {SESSION_SHAPE.map((s) => (
            <li key={s.labelAr} className="rounded-lg bg-blue-100 p-2">
              <Num className="font-bold">{s.minutes}</Num>
              <span className="text-caption"> د</span>
              <p className="text-caption">{s.labelAr}</p>
            </li>
          ))}
        </ol>
      </Box>
    </>
  ),
  why: () => (
    <>
      <P className="text-muted">{WHY_EXERCISES.intro}</P>
      {WHY_EXERCISES.items.map((it) => (
        <Box key={it.finding}>
          <Badge tone="pink">{it.source}</Badge>
          <h2 className="mt-1 text-heading">
            <T>{it.finding}</T>
          </h2>
          <P>{it.solution}</P>
        </Box>
      ))}
      <Box title={WHY_EXERCISES.machines.title} tone="blue">
        <P>{WHY_EXERCISES.machines.body}</P>
      </Box>
    </>
  ),
  rules: () => (
    <>
      <P className="text-muted">{WEIGHT_RULES.intro}</P>
      {WEIGHT_RULES.rules.map((r, i) => (
        <Box key={r.title}>
          <h2 className="text-heading">
            <Num>{i + 1}</Num>. <T>{r.title}</T>
          </h2>
          <P>{r.body}</P>
          {'example' in r && (
            <ol className="mt-2 flex flex-wrap gap-2">
              {r.example.map((e) => (
                <li key={e.label} className="rounded-lg bg-blue-100 px-3 py-1 text-center">
                  <Num className="font-bold">{e.value}</Num>
                  <p className="text-caption">{e.label}</p>
                </li>
              ))}
            </ol>
          )}
        </Box>
      ))}
    </>
  ),
  warmup: () => (
    <>
      <P className="text-muted">{WARMUP.intro}</P>
      {[WARMUP.warmup, WARMUP.stretch].map((x) => (
        <Box key={x.title} title={x.title}>
          <p className="font-semibold">
            <T>{x.headline}</T>
          </p>
          <P>{x.body}</P>
        </Box>
      ))}
      <Box title={WARMUP.rest.title} tone="blue">
        <P>{WARMUP.rest.body}</P>
      </Box>
      <Box title={WARMUP.choose.title} tone="pink">
        <P>{WARMUP.choose.body}</P>
      </Box>
    </>
  ),
  cardio: () => (
    <>
      <Box tone="blue">
        <P>{`ليش؟ ${CARDIO_DAY.why}`}</P>
      </Box>
      <Box title={CARDIO_DAY.early.title}>
        <P className="text-muted">{CARDIO_DAY.early.intensity}</P>
        <ul className="mt-2 space-y-2">
          {CARDIO_DAY.early.parts.map((p) => (
            <li key={p.nameAr} className="flex items-center gap-3">
              <ExerciseMedia id={p.illustration} name={p.illustration} className="h-12 w-16" />
              <span className="flex-1 font-semibold">{p.nameAr}</span>
              <Badge tone="pink">
                <Num>{p.minutes}</Num> د
              </Badge>
            </li>
          ))}
        </ul>
      </Box>
      <Box title={CARDIO_DAY.later.title}>
        <p className="font-semibold">{CARDIO_DAY.later.intervals.nameAr}</p>
        <P>{CARDIO_DAY.later.intervals.body}</P>
      </Box>
      <Box title={CARDIO_DAY.abs.title}>
        <P>{CARDIO_DAY.abs.body}</P>
      </Box>
      <Box title={CARDIO_DAY.arms.title} tone="blue">
        <P>{CARDIO_DAY.arms.body}</P>
      </Box>
    </>
  ),
  busy: () => (
    <>
      <P className="text-muted">{BUSY_MACHINE_INTRO}</P>
      {(['A', 'B', 'C'] as const).map((d) => (
        <Box key={d} title={`يوم ${d} — ${DAYS[d].nameAr}`}>
          <table className="w-full">
            <caption className="sr-only">بدائل يوم {d}</caption>
            <thead>
              <tr className="text-caption text-muted">
                <th scope="col" className="py-1 text-start">
                  التمرين الأساسي
                </th>
                <th scope="col" className="py-1 text-start">
                  البديل
                </th>
              </tr>
            </thead>
            <tbody>
              {DAYS[d].exercises.map((t) => {
                const ex = getExercise(t.exerciseId);
                const alts = alternativesOf(ex);
                return (
                  <tr key={t.exerciseId} className="border-t border-line">
                    <td className="py-2 pe-2">{ex.nameAr}</td>
                    <td className="py-2 font-semibold">{alts.map((a) => a.nameAr).join(' · ')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Box>
      ))}
      <Box title="الكارديو" tone="blue">
        <P>{CARDIO_DAY.anyMachine}</P>
      </Box>
    </>
  ),
  nutrition: () => (
    <>
      <P className="text-muted">{NUTRITION.basis}</P>
      <Card className="mt-3 text-center">
        <Num className="text-display">{NUTRITION.calories.range}</Num>
        <p className="text-muted">{NUTRITION.calories.floorNote}</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {NUTRITION.macros.map((m) => (
            <div key={m.key} className="rounded-lg bg-blue-100 p-2">
              <DuoIcon name={MACRO_ICON[m.key] ?? 'bowl'} size={28} className="mx-auto mb-1 text-navy" />
              <Num className="text-heading font-bold">{m.grams}</Num>
              <p className="text-caption">جرام {m.labelAr}</p>
              <p className="text-caption text-muted">
                <T>{m.note}</T> · <Num>{`${m.pct}%`}</Num>
              </p>
            </div>
          ))}
        </div>
      </Card>
      <Box title={HAND_PORTIONS.title}>
        <ul className="grid grid-cols-2 gap-2">
          {HAND_PORTIONS.items.map((h) => (
            <li key={h.labelAr} className="rounded-lg bg-pink-100 p-2">
              <p className="flex items-center gap-1.5 font-bold text-pink-ink">
                <DuoIcon name={MACRO_ICON[h.labelAr] ?? 'palm'} size={24} tone="blue" className="text-navy" />
                {h.hand} {h.labelAr}
              </p>
              <p className="text-caption">{h.examples}</p>
            </li>
          ))}
        </ul>
      </Box>
      <Box title={NUTRITION.why.title} tone="blue">
        <P>{NUTRITION.why.body}</P>
      </Box>
    </>
  ),
  meals: () => (
    <>
      {MEAL_DAYS.map((d) => (
        <Box key={d.id} title={d.title}>
          <P className="text-caption text-muted">{d.intro}</P>
          <ul className="mt-2 divide-y divide-line">
            {d.meals.map((m) => (
              <li key={m.nameAr} className="py-2">
                <p className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <DuoIcon name={mealIcon(m.nameAr)} size={22} className="text-navy" />
                    {m.nameAr}
                  </span>
                  <span className="text-caption text-muted">
                    ~<Num>{m.kcal}</Num> سعرة · <Num>{m.proteinG}</Num>ج بروتين
                  </span>
                </p>
                <P>{m.body}</P>
              </li>
            ))}
          </ul>
          <p className="mt-2 rounded-lg bg-blue-100 p-2 font-semibold text-blue-ink">
            المجموع التقريبي: ~<Num>{d.total.kcal}</Num> سعرة · ~<Num>{d.total.proteinG}</Num>ج بروتين
          </p>
        </Box>
      ))}
      <Box title={HOME_FOOD.title} tone="pink">
        <P>{HOME_FOOD.body}</P>
      </Box>
    </>
  ),
  substitutions: () => (
    <>
      <P className="text-muted">{SUBSTITUTIONS.intro}</P>
      {SUBSTITUTIONS.rows.map((r) => (
        <Box key={r.labelAr} title={r.labelAr}>
          <P>{r.items}</P>
        </Box>
      ))}
      <SectionTitle>خففي منها</SectionTitle>
      {SUBSTITUTIONS.reduce.map((r) => (
        <Box key={r.title} title={r.title} tone="pink">
          <P>{r.body}</P>
        </Box>
      ))}
    </>
  ),
  steps: () => (
    <ol className="mt-1 space-y-3">
      {EIGHT_STEPS.map((s, i) => (
        <li key={s.title} className="flex gap-3 rounded-xl bg-surface p-3 shadow-soft">
          <span className="num inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-pink-100 font-bold text-pink-ink">
            {i + 1}
          </span>
          <div>
            <h2 className="text-heading">
              <T>{s.title}</T>
            </h2>
            <P>{s.body}</P>
          </div>
        </li>
      ))}
    </ol>
  ),
  tips: () => (
    <>
      <Card className="mt-1 border-2 border-danger/30 bg-danger-bg">
        <h2 className="flex items-center gap-2 text-heading text-danger">
          <Icon name="alert" /> متى توقفين فورًا
        </h2>
        <ul className="mt-1 list-disc ps-5">
          {STOP_SIGNS.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </Card>
      {TIPS.filter((t) => t.title !== 'متى توقفين فورًا').map((t) => (
        <Box key={t.title} title={t.title}>
          <P>{t.body}</P>
        </Box>
      ))}
    </>
  ),
};

function DistTable({ rows }: { rows: readonly { labelAr: string; sub: string; value: string; status: string }[] }) {
  return (
    <ul className="divide-y divide-line">
      {rows.map((r) => (
        <li key={r.labelAr} className="flex items-center gap-2 py-2">
          <div className="flex-1">
            <p className="font-semibold">{r.labelAr}</p>
            <p className="text-caption text-muted">
              <T>{r.sub}</T>
            </p>
          </div>
          <Num className="font-bold">{r.value}</Num>
          <Badge tone={r.status === 'طبيعية' ? 'success' : 'warning'}>{r.status}</Badge>
        </li>
      ))}
    </ul>
  );
}

export default function InfoPage() {
  const { page = '' } = useParams();
  const nav = useNavigate();
  const meta = [...FOR_YOU_PAGES, ...INFO_PAGES].find((p) => p.slug === page);
  const render = PAGES[page];
  return (
    <Screen>
      <div className="mt-2 flex items-center gap-2">
        <IconButton icon="back" label="رجوع" onClick={() => nav(-1)} />
        <h1 className="text-title">{meta?.title ?? 'الصفحة'}</h1>
      </div>
      {page === 'inbody' && <p className="mt-1 text-caption text-muted">{OVERVIEW.basedOn}</p>}
      <div className="mt-2">{render ? render() : <p className="text-muted">ما لقينا هالصفحة.</p>}</div>
      {(page === 'tips' || page === 'inbody' || page === 'nutrition') && (
        <p className="mt-6 text-center text-caption text-muted">{DISCLAIMER}</p>
      )}
    </Screen>
  );
}

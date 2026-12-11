import { useMemo, useState } from 'react';
import { alternativesOf, findExercise } from '../data/exercises';
import type { EngineData } from '../db/engine';
import { updateSettings } from '../db/repo';
import type { Settings } from '../db/schema';
import { weekStartMonday } from '../logic/dates';
import {
  bodyModel,
  exerciseRecords,
  predictiveAnalysis,
  projectWeight,
  strengthModel,
  weeksToStrength,
  weeksToWeight,
  type SfrEntry,
} from '../logic/predictiveCoachEngine';
import { adherence, monthlyReport } from '../logic/periodReport';
import { summarizeWeek } from '../logic/weeklyBrief';
import { weeklyBrief } from '../services/aiAssistantService';
import { LineChart } from './Chart';
import { DuoIcon } from './DuoIcon';
import { Badge, Button, Card, Num, SectionTitle, SegmentedControl } from './ui';

const VERDICT: Record<SfrEntry['verdict'], { label: string; tone: 'success' | 'neutral' | 'warning' | 'blue' }> = {
  high: { label: 'عائد ممتاز', tone: 'success' },
  ok: { label: 'عائد جيد', tone: 'blue' },
  low: { label: 'عائد ضعيف', tone: 'warning' },
  insufficient: { label: 'نحتاج بيانات أكثر', tone: 'neutral' },
};

export interface AnalyticsProps {
  data: EngineData;
  today: string;
  week: number;
  /** Lab mode: fake data, nothing is saved. */
  demo?: boolean;
}

/** «التحليلات الذكية»: everything the predictive coach found, with the numbers behind it. */
export function AnalyticsView({ data, today, week, demo }: AnalyticsProps) {
  const out = useMemo(
    () => predictiveAnalysis(data, { week, lastDeloadWeek: data.settings.lastDeloadWeek, activeDeloadWeek: data.settings.deloadWeek }),
    [data, week],
  );
  const ranked = out.sfr.filter((e) => e.verdict !== 'insufficient');
  const maxSfr = Math.max(1, ...ranked.map((e) => Math.abs(e.sfr)));
  return (
    <>
      <BriefCard data={data} today={today} week={week} demo={demo} />
      <MonthCard data={data} today={today} />

      <SectionTitle duo="sparkle" tone="sun">
        اكتشافات من بياناتك
      </SectionTitle>
      <Card>
        {out.findings.length === 0 ? (
          <p className="text-muted">ما لقينا نمط واضح بعد. نحتاج 8 حصص على الأقل مع تسجيل أكلك (الكارب والبروتين والسعرات) ونومك.</p>
        ) : (
          <ul className="space-y-3" data-testid="findings">
            {out.findings.map((f) => (
              <li key={f.id} data-finding={f.factor}>
                <p className="font-semibold">{f.textAr}</p>
                <p className="text-caption text-muted">
                  من <Num>{f.n}</Num> حصة · {f.confidence === 'good' ? 'نمط ثابت' : 'مؤشر أولي'}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <SectionTitle duo="muscle" tone="pink">
        أي تمارينك يشتغل معك أكثر؟
      </SectionTitle>
      <Card>
        {ranked.length === 0 ? (
          <p className="text-muted">نحتاج 3 حصص لكل تمرين على مدى أسبوعين على الأقل عشان نقارن.</p>
        ) : (
          <ul className="space-y-3" data-testid="sfr">
            {ranked.map((e) => (
              <li key={e.exerciseId} data-sfr={e.exerciseId} data-verdict={e.verdict}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{e.nameAr}</span>
                  <Badge tone={VERDICT[e.verdict].tone}>{VERDICT[e.verdict].label}</Badge>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-bg" aria-hidden="true">
                  <div
                    className={e.verdict === 'low' ? 'h-full bg-warning' : 'h-full bg-pink-ink'}
                    style={{ width: `${Math.max(4, (Math.max(0, e.sfr) / maxSfr) * 100)}%` }}
                  />
                </div>
                <p className="text-caption text-muted">
                  قوتك التقديرية {e.gainPctWeek >= 0 ? '+' : ''}
                  <Num>{e.gainPctWeek}</Num>% بالأسبوع · الإجهاد <Num>{Math.round(e.fatigue * 100)}</Num>/100 · <Num>{e.sessions}</Num> حصص
                </p>
                {e.verdict === 'low' && alternativesOf(findExercise(e.exerciseId)!)[0] && (
                  <p className="text-caption text-muted">جرّبي بديله: {alternativesOf(findExercise(e.exerciseId)!)[0]!.nameAr}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {out.forecasts.length > 0 && (
        <>
          <SectionTitle duo="bolt" tone="blue">
            تنبيهات مبكرة
          </SectionTitle>
          <Card>
            <ul className="space-y-3" data-testid="forecasts">
              {out.forecasts.map((f) => (
                <li key={f.exerciseId} data-forecast={f.exerciseId}>
                  <p className="font-semibold">{f.nameAr}</p>
                  <p className="text-muted">
                    الجهد ارتفع من باقي ~<Num>{f.rirBefore}</Num> إلى ~<Num>{f.rirAfter}</Num> تكرار، وقوتك التقديرية{' '}
                    {f.e1rmChangePct >= 0 ? '+' : ''}
                    <Num>{f.e1rmChangePct}</Num>%.
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}

      <Simulator data={data} today={today} />
    </>
  );
}

/* ───────── weekly brief ───────── */

export function BriefCard({ data, today, week, demo }: AnalyticsProps) {
  const key = weekStartMonday(today);
  const cached = demo ? undefined : data.settings.brief?.key === key ? data.settings.brief : undefined;
  const [local, setLocal] = useState<{ brief: NonNullable<Settings['brief']>['brief']; source: 'ai' | 'local' } | undefined>();
  const [busy, setBusy] = useState(false);
  const shown = local ?? (cached ? { brief: cached.brief, source: cached.source } : undefined);
  const make = async () => {
    setBusy(true);
    const a = await weeklyBrief(summarizeWeek(data, today, week), !!data.settings.aiEnabled && !demo);
    setLocal({ brief: a.value, source: a.source });
    if (!demo) await updateSettings({ brief: { key, brief: a.value, source: a.source } });
    setBusy(false);
  };
  return (
    <Card className="mt-3">
      <h2 className="flex items-center gap-2 text-heading">
        <DuoIcon name="book" tone="blue" size={26} className="text-navy" />
        بريف الأسبوع
      </h2>
      {shown ? (
        <div data-testid="brief" className="mt-2 space-y-2">
          <p>
            <span className="font-bold">إنجازك: </span>
            {shown.brief.wins}
          </p>
          <p>
            <span className="font-bold">يحتاج تعديل: </span>
            {shown.brief.fixes}
          </p>
          <p>
            <span className="font-bold">قرار الأسبوع الجاي: </span>
            {shown.brief.decision}
          </p>
          <p className="text-caption text-muted">
            {shown.source === 'ai' ? 'كتبه الذكاء الاصطناعي من أرقام أسبوعك.' : 'مكتوب داخل التطبيق من أرقامك (بدون إنترنت).'}
          </p>
        </div>
      ) : (
        <p className="mt-1 text-muted">ملخص قصير من 3 نقاط لأسبوعك: إنجاز، شي يحتاج تعديل، وقرار واحد للأسبوع الجاي.</p>
      )}
      <Button className="mt-3" variant={shown ? 'ghost' : 'secondary'} icon="star" disabled={busy} onClick={() => void make()}>
        {busy ? 'لحظة…' : shown ? 'حدّثي البريف' : 'اكتبي لي بريف الأسبوع'}
      </Button>
    </Card>
  );
}

/* ───────── what-if simulator ───────── */

const DELTAS = ['-200', '-100', '0', '100', '200'] as const;
const WEEKS = ['4', '8', '12'] as const;

function Simulator({ data, today }: { data: EngineData; today: string }) {
  const m = useMemo(() => bodyModel(data.habits, today), [data.habits, today]);
  const strengths = useMemo(() => {
    const recs = exerciseRecords(data);
    return [...recs.keys()].map((id) => strengthModel(recs, id)).filter((x): x is NonNullable<typeof x> => !!x);
  }, [data]);
  const [delta, setDelta] = useState<(typeof DELTAS)[number]>('-200');
  const [weeks, setWeeks] = useState<(typeof WEEKS)[number]>('8');
  const [goalText, setGoalText] = useState('');
  const [exId, setExId] = useState('');
  const [targetText, setTargetText] = useState('');

  const path = m ? projectWeight(m, Number(delta), Number(weeks)) : [];
  const goal = Number(goalText);
  const sm = strengths.find((s) => s.exerciseId === (exId || strengths[0]?.exerciseId));
  const target = Number(targetText);
  return (
    <>
      <SectionTitle duo="map" tone="sun">
        لو غيّرتي… وش يصير؟
      </SectionTitle>
      <div data-testid="simulator">
        <Card>
          {!m ? (
            <p className="text-muted">للمحاكاة نحتاج وزنك 8 مرات وسعراتك 7 أيام خلال آخر 3 أسابيع. سجليها من «العادات».</p>
          ) : (
            <>
              <p className="text-muted">
                وضعك الحين: متوسط وزنك <Num>{m.maKg.toFixed(1)}</Num> كجم، يتغيّر {m.slopeKgWeek >= 0 ? '+' : ''}
                <Num>{m.slopeKgWeek.toFixed(2)}</Num> كجم بالأسبوع، وسعراتك الفعلية ~<Num>{Math.round(m.avgKcal)}</Num> وحرقك التقديري ~
                <Num>{Math.round(m.tdee)}</Num>.
              </p>
              <div className="mt-3">
                <SegmentedControl
                  label="تغيير السعرات باليوم"
                  value={delta}
                  onChange={setDelta}
                  options={DELTAS.map((d) => ({ value: d, label: Number(d) > 0 ? `+${d}` : d }))}
                />
                <div className="mt-2">
                  <SegmentedControl
                    label="المدة بالأسابيع"
                    value={weeks}
                    onChange={setWeeks}
                    options={WEEKS.map((w) => ({ value: w, label: `${w} أسابيع` }))}
                  />
                </div>
              </div>
              <p className="mt-3 font-semibold" data-sim="result">
                بعد <Num>{weeks}</Num> أسابيع: <Num>{path.at(-1)!.kg.toFixed(1)}</Num> كجم ({path.at(-1)!.kg - m.maKg >= 0 ? '+' : ''}
                <Num>{(path.at(-1)!.kg - m.maKg).toFixed(1)}</Num>)
              </p>
              <LineChart title="توقع الوزن" unit="كجم" points={path.map((p) => ({ label: `${p.week}`, value: p.kg }))} height={140} />
              <label className="mt-3 block font-semibold">
                وزن هدفك (كجم)
                <input
                  inputMode="decimal"
                  type="number"
                  className="mt-1 block min-h-tap w-full rounded-md border-2 border-line bg-surface px-3"
                  value={goalText}
                  onChange={(e) => setGoalText(e.target.value)}
                />
              </label>
              {goal > 0 && (
                <p className="mt-1" data-sim="goal">
                  {(() => {
                    const now = weeksToWeight(m, goal, 0);
                    const chg = weeksToWeight(m, goal, Number(delta));
                    return (
                      <>
                        بوتيرتك الحالية:{' '}
                        {now === null ? (
                          'ما بتوصلين له (الاتجاه معاكس)'
                        ) : now === 0 ? (
                          'أنتِ فيه'
                        ) : (
                          <>
                            <Num>{now}</Num> أسبوع
                          </>
                        )}
                        . مع {Number(delta) > 0 ? `+${delta}` : delta} سعرة:{' '}
                        {chg === null ? (
                          'ما بتوصلين له'
                        ) : chg === 0 ? (
                          'أنتِ فيه'
                        ) : (
                          <>
                            <Num>{chg}</Num> أسبوع
                          </>
                        )}
                        .
                      </>
                    );
                  })()}
                </p>
              )}
              <p className="mt-2 text-caption text-muted">
                تقدير من آخر 3 أسابيع في بياناتك، مو وعد: الجسم يتأقلم والوزن يتذبذب، فاعتبريه اتجاه عام.
              </p>
            </>
          )}
          {strengths.length > 0 && sm && (
            <div className="mt-4 border-t border-line pt-3">
              <label className="block font-semibold">
                متى أوصل لقوة معينة؟
                <select
                  className="mt-1 block min-h-tap w-full rounded-md border-2 border-line bg-surface px-3"
                  value={sm.exerciseId}
                  onChange={(e) => setExId(e.target.value)}
                >
                  {strengths.map((s) => (
                    <option key={s.exerciseId} value={s.exerciseId}>
                      {s.nameAr}
                    </option>
                  ))}
                </select>
              </label>
              <p className="mt-1 text-muted">
                قوتك التقديرية (1RM) الحين ~<Num>{sm.currentKg}</Num> كجم وتزيد <Num>{sm.gainKgWeek}</Num> كجم بالأسبوع.
              </p>
              <label className="mt-2 block font-semibold">
                الهدف (كجم، 1RM تقديري)
                <input
                  inputMode="decimal"
                  type="number"
                  className="mt-1 block min-h-tap w-full rounded-md border-2 border-line bg-surface px-3"
                  value={targetText}
                  onChange={(e) => setTargetText(e.target.value)}
                />
              </label>
              {target > 0 && (
                <p className="mt-1" data-sim="strength">
                  {(() => {
                    const w = weeksToStrength(sm, target);
                    return w === null ? (
                      'قوتك ثابتة في هالتمرين، فما أقدر أقدّر لك موعد.'
                    ) : w === 0 ? (
                      'وصلتي له!'
                    ) : (
                      <>
                        على وتيرتك تقريبًا بعد <Num>{w}</Num> أسبوع (غالبًا أبطأ لأن التقدم يهدأ مع الوقت).
                      </>
                    );
                  })()}
                </p>
              )}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}

/** «شهرك» + flexible consistency: no fixed weekdays, a missed week never erases earlier ones. */
export function MonthCard({ data, today }: { data: EngineData; today: string }) {
  const r = useMemo(() => monthlyReport(data, today), [data, today]);
  const a = useMemo(
    () =>
      adherence(
        data.sessions.filter((s) => !s.manual).map((s) => s.date),
        today,
      ),
    [data.sessions, today],
  );
  return (
    <div data-testid="month-card">
      <Card className="mt-3" aria-label="شهرك">
        <h2 className="flex items-center gap-2 text-heading">
          <DuoIcon name="calendar" tone="blue" size={26} className="text-navy" />
          شهرك
        </h2>
        <p className="mt-1 font-semibold">{r.headlineAr}</p>
        <ul className="mt-2 grid grid-cols-3 gap-2 text-center">
          <li className="rounded-lg bg-bg p-2">
            <Num className="text-title font-bold">{r.sessions}</Num>
            <p className="text-caption text-muted">حصة</p>
          </li>
          <li className="rounded-lg bg-bg p-2">
            <Num className="text-title font-bold">{r.volumeKg.toLocaleString('en')}</Num>
            <p className="text-caption text-muted">كجم رفعتيها</p>
          </li>
          <li className="rounded-lg bg-bg p-2">
            <Num className="text-title font-bold">{r.prs}</Num>
            <p className="text-caption text-muted">رقم جديد</p>
          </li>
        </ul>
        {(r.avgKcal || r.weightChangeKg !== undefined) && (
          <p className="mt-2 text-caption text-muted">
            {r.avgKcal ? `متوسط سعراتك ${r.avgKcal}${r.avgProteinG ? ` وبروتينك ${r.avgProteinG} غ` : ''}. ` : ''}
            {r.weightChangeKg !== undefined ? `اتجاه وزنك ${r.weightChangeKg > 0 ? '+' : ''}${r.weightChangeKg} كجم (متوسط متحرك).` : ''}
          </p>
        )}
        <p className="mt-2 text-pink-ink" data-testid="adherence-line">
          {a.lineAr}
        </p>
        <ul className="mt-2 flex gap-1" aria-label="آخر 8 أسابيع">
          {a.weeks.map((w) => (
            <li
              key={w.weekStart}
              title={`${w.sessions} حصص`}
              className={`h-6 flex-1 rounded ${w.sessions >= 3 ? 'bg-pink-ink' : w.sessions >= 1 ? 'bg-pink-400' : 'bg-blue-100'}`}
            />
          ))}
        </ul>
        <p className="mt-1 text-caption text-muted">
          كل مربع أسبوع: غامق = أسبوع كامل، متوسط = رجعتي، فاتح = راحة. الأسبوع الفايت ما يمسح اللي قبله.
        </p>
      </Card>
    </div>
  );
}

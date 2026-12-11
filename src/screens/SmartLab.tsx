import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnalyticsView } from '../components/Analytics';
import { SmartRecs } from '../components/SmartRecs';
import { Screen } from '../components/TabBar';
import { Button, Card, SectionTitle, SegmentedControl } from '../components/ui';
import { computeRecs } from '../db/engine';
import { livePivot } from '../logic/predictiveCoachEngine';
import { SCENARIOS, runScenario } from '../data/scenarios';
import { seed6Weeks } from '../data/seed6w';

const SEED = seed6Weeks();

/** Mock of the live pivot: first leg-press set came out 3 reps short at max effort. */
const PIVOT_DEMO = livePivot({ exerciseId: 'leg-press', weight: 80, reps: 7, effort: '0', rangeMin: 10, remainingSets: 2, stepKg: 5 });

function SixWeeks() {
  const [log, setLog] = useState('');
  const recs = computeRecs(
    SEED.data,
    { today: SEED.today, nowMs: Date.parse(`${SEED.today}T09:00:00`), week: SEED.week, nextDayId: 'A' },
    { includeHidden: true },
  );
  return (
    <>
      <Card>
        <p className="font-bold">٦ أسابيع تجريبية كاملة</p>
        <p className="text-muted">
          ٢٤ حصة، أكل ونوم ووزن يومي، فيها قصص مزروعة: تمرين نجم، تمرين ضعيف العائد، تمرين يتعب، تأثير الكارب على أداء الأرجل، ووزن ثابت
          أسبوعين.
        </p>
      </Card>
      <SmartRecs
        recs={recs}
        demo
        max={4}
        onApply={(r) => setLog(`طُبّق (تجربة): ${r.title}`)}
        onSnooze={(r) => setLog(`تأجيل (تجربة): ${r.title}`)}
        onIgnore={(r) => setLog(`تجاهل (تجربة): ${r.title}`)}
      />
      {log && (
        <p role="status" className="text-muted">
          {log}
        </p>
      )}
      {PIVOT_DEMO && (
        <Card className="mt-3">
          <p className="font-bold">التكيّف اللحظي أثناء التمرين</p>
          <p className="text-muted" data-lab-pivot>
            {PIVOT_DEMO.messageAr}
          </p>
        </Card>
      )}
      <AnalyticsView data={SEED.data} today={SEED.today} week={SEED.week} demo />
    </>
  );
}

/** Simulation lab: runs the engine on fake in-memory data. Nothing here is written to the database. */
export default function SmartLab() {
  const nav = useNavigate();
  const [id, setId] = useState(SCENARIOS[0]!.id);
  const [log, setLog] = useState('');
  const [mode, setMode] = useState<'scenarios' | 'six'>('scenarios');
  const sc = SCENARIOS.find((s) => s.id === id)!;
  const recs = runScenario(sc);
  const ok = recs.some((r) => r.id.startsWith(sc.expects));
  return (
    <Screen title="مختبر الذكاء">
      <Card>
        <p className="text-muted">بيانات تجريبية جاهزة تشغّل المحرك فورًا وتوريك قراراته. القرارات هنا ما تتحفظ.</p>
        <Button variant="ghost" onClick={() => nav('/more')}>
          رجوع
        </Button>
      </Card>
      <div className="mt-2" data-lab-mode={mode}>
        <SegmentedControl<'scenarios' | 'six'>
          label="نوع التجربة"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'scenarios', label: 'سيناريوهات' },
            { value: 'six', label: '٦ أسابيع كاملة' },
          ]}
        />
      </div>
      {mode === 'six' ? (
        <SixWeeks />
      ) : (
        <>
          <SectionTitle>اختاري سيناريو</SectionTitle>
          <div className="flex flex-col gap-2" role="group" aria-label="السيناريوهات">
            {SCENARIOS.map((s) => (
              <Button
                key={s.id}
                variant={s.id === id ? 'primary' : 'ghost'}
                onClick={() => {
                  setId(s.id);
                  setLog('');
                }}
                data-scenario={s.id}
              >
                {s.title}
              </Button>
            ))}
          </div>
          <Card>
            <p className="font-bold">{sc.title}</p>
            <p className="text-muted">{sc.description}</p>
            <p className="mt-2 text-caption" data-lab-check>
              {ok ? 'المحرك أصدر القرار المتوقع ✓' : 'المحرك ما أصدر القرار المتوقع'}
            </p>
          </Card>
          {recs.length > 0 ? (
            <SmartRecs
              recs={recs}
              demo
              onApply={(r) => setLog(`طُبّق (تجربة): ${r.title}`)}
              onSnooze={(r) => setLog(`تأجيل (تجربة): ${r.title}`)}
              onIgnore={(r) => setLog(`تجاهل (تجربة): ${r.title}`)}
            />
          ) : (
            <Card>ما فيه توصيات لهذا السيناريو.</Card>
          )}
          {log && (
            <p role="status" className="text-muted">
              {log}
            </p>
          )}
        </>
      )}
    </Screen>
  );
}

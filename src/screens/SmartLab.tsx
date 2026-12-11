import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SmartRecs } from '../components/SmartRecs';
import { Screen } from '../components/TabBar';
import { Button, Card, SectionTitle } from '../components/ui';
import { SCENARIOS, runScenario } from '../data/scenarios';

/** Simulation lab: runs the engine on fake in-memory data. Nothing here is written to the database. */
export default function SmartLab() {
  const nav = useNavigate();
  const [id, setId] = useState(SCENARIOS[0]!.id);
  const [log, setLog] = useState('');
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
      <SectionTitle>اختاري سيناريو</SectionTitle>
      <div className="flex flex-col gap-2" role="group" aria-label="السيناريوهات">
        {SCENARIOS.map((s) => (
          <Button key={s.id} variant={s.id === id ? 'primary' : 'ghost'} onClick={() => { setId(s.id); setLog(''); }} data-scenario={s.id}>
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
        <SmartRecs recs={recs} demo onApply={(r) => setLog(`طُبّق (تجربة): ${r.title}`)} onSnooze={(r) => setLog(`تأجيل (تجربة): ${r.title}`)} onIgnore={(r) => setLog(`تجاهل (تجربة): ${r.title}`)} />
      ) : (
        <Card>ما فيه توصيات لهذا السيناريو.</Card>
      )}
      {log && <p role="status" className="text-muted">{log}</p>}
    </Screen>
  );
}

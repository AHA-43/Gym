import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { AnalyticsView } from '../components/Analytics';
import { Screen } from '../components/TabBar';
import { Button, Card, Skeleton } from '../components/ui';
import { loadEngineData } from '../db/engine';
import { useProgram, useSettings, useToday } from '../hooks/useApp';

/** «التحليلات الذكية»: the predictive coach on her real data. */
export default function Analytics() {
  const nav = useNavigate();
  const settings = useSettings();
  const today = useToday();
  const prog = useProgram(settings, today);
  const data = useLiveQuery(() => loadEngineData(), [settings, prog?.done]);
  return (
    <Screen title="التحليلات الذكية">
      <Button variant="ghost" onClick={() => nav('/more')}>
        رجوع
      </Button>
      {!data || !prog ? (
        <Skeleton className="mt-4 h-48 w-full" />
      ) : (
        <>
          <Card className="mt-2">
            <p className="text-muted">كل شي هنا محسوب داخل جوالك من بياناتك بمعادلات، بدون إنترنت. الأرقام تقديرات، مو أحكام.</p>
          </Card>
          <AnalyticsView data={data} today={today} week={prog.week} />
        </>
      )}
    </Screen>
  );
}

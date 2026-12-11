import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { applyRec, computeRecs, hideRec, loadEngineData } from '../db/engine';
import { saveHabit, updateSettings } from '../db/repo';
import type { HabitLog, Settings } from '../db/schema';
import { GOAL_AR, weeklyTrend, type Goal } from '../logic/adaptiveEngine';
import { SmartRecs } from './SmartRecs';
import { DuoIcon } from './DuoIcon';
import { useToast } from './Toast';
import { Card, Num, SegmentedControl } from './ui';

const GOALS: Goal[] = ['cut', 'maintain', 'bulk'];

function NumberField({ label, value, onCommit, step, unit }: { label: string; value?: number; onCommit: (v: number | undefined) => void; step: string; unit: string }) {
  const [text, setText] = useState(value?.toString() ?? '');
  useEffect(() => setText(value?.toString() ?? ''), [value]);
  return (
    <label className="block font-semibold">
      {label} <span className="text-caption font-normal text-muted">({unit})</span>
      <input
        inputMode="decimal"
        type="number"
        step={step}
        min={0}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => {
          const n = Number(text);
          onCommit(text.trim() === '' || !Number.isFinite(n) || n <= 0 ? undefined : n);
        }}
        className="mt-1 block min-h-tap w-full rounded-md border-2 border-line bg-surface px-3"
      />
    </label>
  );
}

/** «التغذية»: today's weight and calories, her goal, and the adaptive calorie advice. */
export function NutritionCard({ settings, today, log, week, nextDayId }: { settings: Settings; today: string; log: HabitLog; week: number; nextDayId: string }) {
  const toast = useToast();
  const nav = useNavigate();
  const goal = settings.goal ?? 'cut';
  const info = useLiveQuery(async () => {
    const data = await loadEngineData();
    if (!data) return null;
    const recs = computeRecs(data, { today, nowMs: Date.now(), week, nextDayId }).filter((r) => r.kind === 'calories');
    const trend = weeklyTrend(
      data.habits.filter((h) => h.weightKg).map((h) => ({ date: h.date, kg: h.weightKg! })),
      today,
    );
    return { recs, trend };
  }, [today, week, nextDayId, settings.goal, settings.kcalTarget, settings.recState, log.weightKg, log.kcal]);
  return (
    <>
      <Card className="mt-3">
        <h2 className="flex items-center gap-2 text-heading">
          <DuoIcon name="protein" tone="sun" size={26} className="text-navy" />
          التغذية
        </h2>
        <div className="mt-2">
          <SegmentedControl<Goal> label="هدفك" value={goal} onChange={(g) => void updateSettings({ goal: g })} options={GOALS.map((g) => ({ value: g, label: GOAL_AR[g] }))} />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <NumberField label="وزنك اليوم" unit="كجم" step="0.1" value={log.weightKg} onCommit={(v) => void saveHabit({ ...log, weightKg: v })} />
          <NumberField label="سعراتك اليوم" unit="سعرة" step="10" value={log.kcal} onCommit={(v) => void saveHabit({ ...log, kcal: v })} />
        </div>
        <div className="mt-3">
          <NumberField label="هدف سعراتك" unit="سعرة" step="50" value={settings.kcalTarget} onCommit={(v) => void updateSettings({ kcalTarget: v })} />
        </div>
        <p className="mt-2 text-caption text-muted">
          {info?.trend ? (
            <>
              متوسط وزنك هالأسبوع <Num>{info.trend.recentAvg.toFixed(1)}</Num> كجم، والأسبوع اللي قبله <Num>{info.trend.previousAvg.toFixed(1)}</Num> ({info.trend.pct >= 0 ? '+' : ''}
              <Num>{info.trend.pct.toFixed(2)}</Num>%).
            </>
          ) : (
            'سجّلي وزنك 4 مرات على الأقل خلال أسبوعين وسعراتك أغلب الأيام، وأضبط لك الهدف تلقائيًا.'
          )}
        </p>
      </Card>
      {info && info.recs.length > 0 && (
        <SmartRecs
          recs={info.recs}
          onApply={(r) =>
            void applyRec(r, today).then((res) => {
              if (res.goto) nav(res.goto);
              else toast({ message: res.message, icon: 'check' });
            })
          }
          onSnooze={(r) => void hideRec(r.id, today, 3)}
          onIgnore={(r) => void hideRec(r.id, today, 14)}
        />
      )}
    </>
  );
}

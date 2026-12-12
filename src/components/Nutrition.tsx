import { frequentMeals } from '../logic/favoriteMeals';
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { applyRec, computeRecs, snoozeRec, ignoreRec, loadEngineData } from '../db/engine';
import { saveHabit, updateSettings } from '../db/repo';
import { db, type HabitLog, type Settings } from '../db/schema';
import { GOAL_AR, weeklyTrend, type Goal } from '../logic/adaptiveEngine';
import { SmartRecs } from './SmartRecs';
import { DuoIcon } from './DuoIcon';
import { useToast } from './Toast';
import { Button, Card, Num, SegmentedControl } from './ui';
import { compressImage } from '../lib/image';
import { totals } from '../logic/mealParser';
import { parseMeal, type MealAnswer } from '../services/aiAssistantService';

const GOALS: Goal[] = ['cut', 'maintain', 'bulk'];

function NumberField({
  label,
  value,
  onCommit,
  step,
  unit,
}: {
  label: string;
  value?: number;
  onCommit: (v: number | undefined) => void;
  step: string;
  unit: string;
}) {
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

const toDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });

/** Log a meal from free text or a photo: estimate → she checks the numbers → one tap saves. */
function MealLogger({ settings, log }: { settings: Settings; log: HabitLog }) {
  const toast = useToast();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [ans, setAns] = useState<MealAnswer | null>(null);
  const [vals, setVals] = useState({ kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 });
  const ai = !!settings.aiEnabled;
  const favs = useLiveQuery(async () => frequentMeals(await db.habits.orderBy('date').reverse().limit(30).toArray()), []);

  const analyse = async (image?: string) => {
    if (!text.trim() && !image) return;
    setBusy(true);
    const a = await parseMeal({ text: text.trim() || undefined, image }, ai);
    setAns(a);
    setVals(totals(a.value));
    setBusy(false);
  };
  const onPhoto = async (f: File | undefined) => {
    if (!f) return;
    if (!ai) {
      toast({ message: 'قراءة الصورة تحتاج تشغيل الذكاء الاصطناعي من الإعدادات', icon: 'info' });
      return;
    }
    let blob = await compressImage(f, 1024, 0.7);
    if (blob.size > 1_200_000) blob = await compressImage(f, 700, 0.6);
    await analyse(await toDataUrl(blob));
  };
  const save = async () => {
    const meal = { text: text.trim() || 'وجبة من صورة', ...vals, approx: true };
    await saveHabit({
      ...log,
      kcal: (log.kcal ?? 0) + vals.kcal,
      proteinG: (log.proteinG ?? 0) + vals.proteinG,
      carbsG: (log.carbsG ?? 0) + vals.carbsG,
      fatG: (log.fatG ?? 0) + vals.fatG,
      meals: [...(log.meals ?? []), meal],
    });
    toast({ message: 'انحفظت الوجبة', icon: 'check' });
    setAns(null);
    setText('');
  };
  const num = (k: keyof typeof vals, label: string, unit: string) => (
    <label className="block font-semibold">
      {label} <span className="text-caption font-normal text-muted">({unit})</span>
      <input
        type="number"
        inputMode="decimal"
        min={0}
        value={vals[k]}
        onChange={(e) => setVals({ ...vals, [k]: Math.max(0, Number(e.target.value) || 0) })}
        className="mt-1 block min-h-tap w-full rounded-md border-2 border-line bg-surface px-3"
      />
    </label>
  );
  return (
    <Card className="mt-3">
      <h2 className="flex items-center gap-2 text-heading">
        <DuoIcon name="protein" tone="pink" size={26} className="text-navy" />
        سجّلي وجبتك
      </h2>
      {!ans && favs && favs.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2" data-testid="fav-meals">
          {favs.map(({ meal }) => (
            <button
              key={meal.text}
              type="button"
              className="min-h-tap rounded-full bg-pink-100 px-3 text-caption font-semibold text-pink-ink"
              onClick={() => setText(meal.text)}
            >
              {meal.text}
            </button>
          ))}
        </div>
      )}
      {ans ? (
        <div data-testid="meal-result">
          {ans.value.items.length > 0 ? (
            <ul className="mt-2 space-y-1">
              {ans.value.items.map((i, k) => (
                <li key={k} className="flex justify-between gap-2">
                  <span>
                    {i.nameAr} <span className="text-caption text-muted">{i.qtyAr}</span>
                  </span>
                  <span className="text-muted">
                    <Num>{i.kcal}</Num> سعرة
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-muted">ما قدرت أحسب شي من الوصف. اكتبي الأرقام بنفسك أو جرّبي وصف ثاني.</p>
          )}
          {ans.unknown.length > 0 && (
            <p className="mt-2 text-caption text-warning">ما عرفت: {ans.unknown.join('، ')}. أضيفي سعراتها بنفسك.</p>
          )}
          <div className="mt-3 grid grid-cols-2 gap-3">
            {num('kcal', 'السعرات', 'سعرة')}
            {num('proteinG', 'البروتين', 'غرام')}
            {num('carbsG', 'الكارب', 'غرام')}
            {num('fatG', 'الدهون', 'غرام')}
          </div>
          <p className="mt-2 text-caption text-muted">
            {ans.source === 'ai' ? 'تقدير الذكاء الاصطناعي.' : 'تقدير من جدول داخل التطبيق.'} تقريبي، عدّلي الأرقام لو تعرفينها قبل الحفظ.
          </p>
          <div className="mt-3 flex gap-2">
            <Button icon="check" onClick={() => void save()}>
              احفظي الوجبة
            </Button>
            <Button variant="ghost" onClick={() => setAns(null)}>
              إلغاء
            </Button>
          </div>
        </div>
      ) : (
        <>
          <textarea
            aria-label="وصف الوجبة"
            className="mt-2 block min-h-[72px] w-full rounded-md border-2 border-line bg-surface px-3 py-2"
            value={text}
            maxLength={400}
            onChange={(e) => setText(e.target.value)}
            placeholder="مثلًا: بيضتين وخبز توست و نص كوب رز"
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button icon="check" disabled={busy || !text.trim()} onClick={() => void analyse()}>
              {busy ? 'لحظة…' : 'احسبي الوجبة'}
            </Button>
            <label className="pressable inline-flex min-h-tap cursor-pointer items-center gap-2 rounded-lg border-2 border-line bg-surface px-4 font-semibold">
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                onChange={(e) => void onPhoto(e.target.files?.[0])}
              />
              صوّري الصحن
            </label>
          </div>
          <p className="mt-2 text-caption text-muted">
            {ai
              ? 'الذكاء الاصطناعي شغّال: الوصف أو الصورة تنرسل للتحليل.'
              : 'بدون إنترنت أو ذكاء اصطناعي أحسب من جدول أكلات داخل التطبيق. الصور تحتاج تشغيله من الإعدادات.'}
          </p>
        </>
      )}
    </Card>
  );
}

/** «التغذية»: today's weight and calories, her goal, and the adaptive calorie advice. */
export function NutritionCard({
  settings,
  today,
  log,
  week,
  nextDayId,
}: {
  settings: Settings;
  today: string;
  log: HabitLog;
  week: number;
  nextDayId: string;
}) {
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
          <SegmentedControl<Goal>
            label="هدفك"
            value={goal}
            onChange={(g) => void updateSettings({ goal: g })}
            options={GOALS.map((g) => ({ value: g, label: GOAL_AR[g] }))}
          />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <NumberField
            label="وزنك اليوم"
            unit="كجم"
            step="0.1"
            value={log.weightKg}
            onCommit={(v) => void saveHabit({ ...log, weightKg: v })}
          />
          <NumberField label="سعراتك اليوم" unit="سعرة" step="10" value={log.kcal} onCommit={(v) => void saveHabit({ ...log, kcal: v })} />
        </div>
        <div className="mt-3">
          <NumberField
            label="هدف سعراتك"
            unit="سعرة"
            step="50"
            value={settings.kcalTarget}
            onCommit={(v) => void updateSettings({ kcalTarget: v })}
          />
        </div>
        <p className="mt-2 text-caption text-muted">
          {info?.trend ? (
            <>
              متوسط وزنك هالأسبوع <Num>{info.trend.recentAvg.toFixed(1)}</Num> كجم، والأسبوع اللي قبله{' '}
              <Num>{info.trend.previousAvg.toFixed(1)}</Num> ({info.trend.pct >= 0 ? '+' : ''}
              <Num>{info.trend.pct.toFixed(2)}</Num>%).
            </>
          ) : (
            'سجّلي وزنك 4 مرات على الأقل خلال أسبوعين وسعراتك أغلب الأيام، وأضبط لك الهدف تلقائيًا.'
          )}
        </p>
      </Card>
      <MealLogger settings={settings} log={log} />
      {info && info.recs.length > 0 && (
        <SmartRecs
          recs={info.recs}
          onApply={(r) =>
            void applyRec(r, today).then((res) => {
              if (res.goto) nav(res.goto);
              else toast({ message: res.message, icon: 'check' });
            })
          }
          onSnooze={(r) => void snoozeRec(r, today)}
          onIgnore={(r) => void ignoreRec(r, today)}
        />
      )}
    </>
  );
}

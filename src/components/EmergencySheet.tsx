import { useState } from 'react';
import type { EmergencyPlan } from '../../api/_lib/aiSchemas';
import type { DayId } from '../data/types';
import { emergencyPlan, type Source } from '../services/aiAssistantService';
import { BottomSheet } from './BottomSheet';
import { Button, Chip, Num } from './ui';

const QUICK = ['عندي 20 دقيقة بس', 'مسافرة وما فيه أجهزة', 'النادي زحمة وأجهزته مشغولة', 'عندي نص ساعة وأبي شي خفيف'];

/** «ظرف طارئ؟»: a temporary session for today. It never touches her program or her session count. */
export function EmergencySheet({
  open,
  onClose,
  week,
  nextDayId,
  aiEnabled,
}: {
  open: boolean;
  onClose: () => void;
  week: number;
  nextDayId: DayId;
  aiEnabled: boolean;
}) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState<{ plan: EmergencyPlan; source: Source } | null>(null);
  const run = async () => {
    if (!text.trim()) return;
    setBusy(true);
    const a = await emergencyPlan(text.trim(), { week, nextDayId }, aiEnabled);
    setPlan({ plan: a.value, source: a.source });
    setBusy(false);
  };
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="ظرف طارئ؟"
      footer={
        plan ? (
          <Button block size="lg" icon="check" onClick={onClose}>
            تمام، شكرًا
          </Button>
        ) : (
          <Button block size="lg" icon="star" disabled={busy || !text.trim()} onClick={() => void run()}>
            {busy ? 'لحظة…' : 'اقترحي لي حصة بديلة'}
          </Button>
        )
      }
    >
      {plan ? (
        <div data-testid="emergency-plan">
          <p className="font-bold">{plan.plan.titleAr}</p>
          <p className="text-muted">
            حوالي <Num>{plan.plan.minutes}</Num> دقيقة
          </p>
          <ol className="mt-2 space-y-2">
            {plan.plan.items.map((i, k) => (
              <li key={k} className="rounded-xl bg-bg p-3">
                <span className="font-semibold">{i.nameAr}</span>
                <span className="block text-muted">
                  <Num>{i.sets}</Num> جولات × {i.repsAr}
                  {i.noteAr ? ` · ${i.noteAr}` : ''}
                </span>
              </li>
            ))}
          </ol>
          {plan.plan.tipAr && <p className="mt-2 text-muted">{plan.plan.tipAr}</p>}
          <p className="mt-2 text-caption text-muted">
            {plan.source === 'ai' ? 'اقتراح الذكاء الاصطناعي.' : 'اقتراح من داخل التطبيق.'} حصة مؤقتة ما تغيّر جدولك ولا تُحسب من حصصك.
          </p>
          <Button variant="ghost" className="mt-2" onClick={() => setPlan(null)}>
            جرّبي ظرف ثاني
          </Button>
        </div>
      ) : (
        <>
          <p className="mb-2 text-muted">اكتبي وضعك (سفر، وقت ضيق، ما فيه أجهزة…) وأقترح لك حصة بديلة لليوم بدون ما أغيّر برنامجك.</p>
          <div className="mb-2 flex flex-wrap gap-2">
            {QUICK.map((q) => (
              <Chip key={q} onClick={() => setText(q)}>
                {q}
              </Chip>
            ))}
          </div>
          <textarea
            className="block min-h-[96px] w-full rounded-md border-2 border-line bg-surface px-3 py-2"
            aria-label="وصف الظرف الطارئ"
            value={text}
            maxLength={300}
            onChange={(e) => setText(e.target.value)}
            placeholder="مثلًا: في فندق وعندي 25 دقيقة"
          />
        </>
      )}
    </BottomSheet>
  );
}

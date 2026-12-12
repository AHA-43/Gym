import { useState } from 'react';
import { updateSettings } from '../db/repo';
import type { Settings } from '../db/schema';
import { enableReminders, hourLabel } from '../lib/push';
import { CUES, PLACES, defaultPlan, hourAr, planSentence, type IfThenPlan } from '../logic/plan';
import { DuoIcon } from './DuoIcon';
import { Icon } from './Icon';
import { useToast } from './Toast';
import { Button, Card, Chip } from './ui';

const HOURS = [6, 7, 8, 12, 15, 16, 17, 18, 19, 20, 21];

/**
 * Implementation intention: «لو [موقف] أسوي [فعل] الساعة [وقت]».
 * A concrete if-then plan makes the habit far more likely than "I'll train this week".
 */
export function PlanCard({ settings }: { settings: Settings }) {
  const toast = useToast();
  const plan = settings.plan;
  const [editing, setEditing] = useState(false);
  const [remindState, setRemindState] = useState<'idle' | 'loading' | 'done'>('idle');
  const [draft, setDraft] = useState<IfThenPlan>(plan ?? defaultPlan());

  const save = async () => {
    await updateSettings({ plan: draft });
    setEditing(false);
    toast({ message: 'حفظنا خطتك 💗', icon: 'check' });
  };

  const remind = async () => {
    if (!plan) return;
    setRemindState('loading');
    const res = await enableReminders({ hour: plan.hour, days: 'training', name: settings.name?.trim() || 'اسما' });
    setRemindState(res === 'ok' ? 'done' : 'idle');
    if (res === 'ok') {
      await updateSettings({ reminder: { enabled: true, hour: plan.hour, minute: 0, days: 'training' } });
      toast({ message: `بنذكرك الساعة ${hourLabel(plan.hour)} في أيام التمرين 🔔`, icon: 'check' });
    } else if (res === 'needs-install') toast({ message: 'ثبّتي التطبيق على الشاشة الرئيسية أول 📲', icon: 'info' });
    else if (res === 'denied')
      toast({ message: 'الإشعارات مقفلة. فعّليها من إعدادات الآيفون ← خطتي ← الإشعارات', icon: 'info', durationMs: 7000 });
    else toast({ message: 'ما ضبط الحين، جربي بعد شوي', icon: 'info' });
  };

  if (plan && !editing) {
    return (
      <Card className="mt-3">
        <div className="flex items-start gap-3">
          <DuoIcon name="target" tone="pink" size={30} className="mt-0.5 shrink-0 text-navy" />
          <div className="min-w-0 flex-1">
            <p className="text-caption font-semibold text-muted">خطتك</p>
            <p className="font-semibold">{planSentence(plan)}</p>
          </div>
          <button
            type="button"
            aria-label="عدّلي الخطة"
            onClick={() => {
              setDraft(plan);
              setEditing(true);
            }}
            className="pressable inline-flex min-h-tap min-w-tap items-center justify-center rounded-full text-blue-ink"
          >
            <Icon name="settings" size={20} />
          </button>
        </div>
        {!settings.reminder?.enabled && (
          <Button
            variant="secondary"
            block
            className="mt-3"
            icon="clock"
            loading={remindState === 'loading'}
            success={remindState === 'done'}
            onClick={() => void remind()}
          >
            ذكّريني الساعة {hourAr(plan.hour)}
          </Button>
        )}
      </Card>
    );
  }

  if (!plan && !editing) {
    return (
      <Card className="mt-3">
        <div className="flex items-start gap-3">
          <DuoIcon name="target" tone="pink" size={30} className="mt-0.5 shrink-0 text-navy" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">خلّي تمرينك له وقت ثابت</p>
            <p className="text-muted">لما تربطين التمرين بشي تسوينه كل يوم، يصير أسهل بكثير. «لو… أسوي…»</p>
          </div>
        </div>
        <Button variant="secondary" block className="mt-3" onClick={() => setEditing(true)}>
          حددي خطتك
        </Button>
      </Card>
    );
  }

  return (
    <Card className="mt-3">
      <h2 className="flex items-center gap-2 text-heading">
        <DuoIcon name="target" tone="pink" size={26} className="text-navy" /> خطتك: لو… أسوي…
      </h2>
      <fieldset className="mt-3">
        <legend className="mb-1 font-semibold">متى؟ لو</legend>
        <div className="flex flex-wrap gap-2">
          {CUES.map((c) => (
            <Chip key={c.id} selected={draft.cue === c.id} onClick={() => setDraft({ ...draft, cue: c.id })}>
              {c.label}
            </Chip>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-3">
        <legend className="mb-1 font-semibold">وين؟</legend>
        <div className="flex flex-wrap gap-2">
          {PLACES.map((p) => (
            <Chip key={p.id} selected={draft.place === p.id} onClick={() => setDraft({ ...draft, place: p.id })}>
              {p.label}
            </Chip>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-3">
        <legend className="mb-1 font-semibold">الساعة كم تبدين؟</legend>
        <div className="flex flex-wrap gap-2">
          {HOURS.map((h) => (
            <Chip key={h} selected={draft.hour === h} onClick={() => setDraft({ ...draft, hour: h })}>
              {hourAr(h)}
            </Chip>
          ))}
        </div>
      </fieldset>
      <p className="mt-3 rounded-lg bg-pink-100 p-3 font-semibold text-pink-ink" aria-live="polite">
        {planSentence(draft)}
      </p>
      <div className="mt-3 flex gap-3">
        <Button variant="secondary" className="flex-1" onClick={() => setEditing(false)}>
          إلغاء
        </Button>
        <Button className="flex-1" icon="check" onClick={() => void save()}>
          احفظي
        </Button>
      </div>
    </Card>
  );
}

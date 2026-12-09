import { DuoIcon } from './DuoIcon';
import { useMemo, useState } from 'react';
import { updateSettings } from '../db/repo';
import type { Settings } from '../db/schema';
import { disableReminders, enableReminders, pushSupport, timeLabel, sendTestReminder } from '../lib/push';
import { dayKind, reminderMessage, type ReminderDays } from '../shared/reminders';
import { Icon } from './Icon';
import { useToast } from './Toast';
import { Button, Card, cx } from './ui';

/** Half-hour slots as minutes since midnight. */
const SLOTS = Array.from({ length: 48 }, (_, i) => i * 30);

/** iOS-style preview of what the daily nudge looks like. */
function Preview({ name, at }: { name: string; at: number }) {
  const msg = useMemo(() => reminderMessage(name, dayKind(new Date().getDay()), Math.floor(Date.now() / 60000)), [name]);
  return (
    <div className="rounded-2xl bg-surface/90 p-3 shadow-lift" aria-label="مثال على الإشعار">
      <div className="flex items-center gap-2 text-caption text-muted">
        <img src="/icons/icon-192.png" alt="" className="h-5 w-5 rounded-md" />
        <span className="font-semibold">خطتي</span>
        <span className="ms-auto">{timeLabel(Math.floor(at / 60), at % 60)}</span>
      </div>
      <p className="mt-1 font-bold">{msg.title}</p>
      <p className="text-navy">{msg.body}</p>
    </div>
  );
}

export function RemindersCard({ settings, compact, onDismiss }: { settings: Settings; compact?: boolean; onDismiss?: () => void }) {
  const toast = useToast();
  const r = settings.reminder;
  // Default: early morning, 6:30.
  const [at, setAt] = useState(r ? r.hour * 60 + (r.minute ?? 0) : 6 * 60 + 30);
  const [days, setDays] = useState<ReminderDays>(r?.days ?? 'all');
  const [busy, setBusy] = useState(false);
  const support = pushSupport();
  const name = settings.name?.trim() || 'اسما';

  const enable = async (a = at, d = days) => {
    setBusy(true);
    const res = await enableReminders({ hour: Math.floor(a / 60), minute: a % 60, days: d, name });
    setBusy(false);
    if (res === 'ok') {
      await updateSettings({ reminder: { enabled: true, hour: Math.floor(a / 60), minute: a % 60, days: d } });
      toast({ message: `تم! بنذكرك كل يوم الساعة ${timeLabel(Math.floor(a / 60), a % 60)} 🔔`, icon: 'check' });
    } else if (res === 'denied') {
      toast({ message: 'الإشعارات مقفلة. فعّليها من إعدادات الآيفون ← خطتي ← الإشعارات', icon: 'info', durationMs: 7000 });
    } else if (res === 'needs-install') {
      toast({ message: 'ثبّتي التطبيق على الشاشة الرئيسية أول 📲', icon: 'info' });
    } else {
      toast({ message: 'ما ضبط الحين، جربي بعد شوي والنت شغال', icon: 'info' });
    }
  };

  const change = async (a: number, d: ReminderDays) => {
    setAt(a);
    setDays(d);
    if (r?.enabled) await enable(a, d);
  };

  if (support === 'needs-install') {
    return (
      <Card className="hero-glow">
        <p className="flex items-center gap-2 text-heading">
          <DuoIcon name="bell" tone="sun" size={28} className="anim-ring text-navy" />
          تذكير يومي بالنادي
        </p>
        <p className="mt-1 text-muted">عشان توصلك الإشعارات على الآيفون، لازم التطبيق يكون على الشاشة الرئيسية:</p>
        <ol className="mt-2 list-decimal space-y-1 ps-5">
          <li>من سفاري اضغطي زر المشاركة</li>
          <li>«إضافة إلى الشاشة الرئيسية»</li>
          <li>افتحي خطتي من الأيقونة، وفعّلي التذكير من هنا</li>
        </ol>
        {onDismiss && (
          <Button variant="ghost" className="mt-2" onClick={onDismiss}>
            بعدين
          </Button>
        )}
      </Card>
    );
  }
  if (support === 'unsupported') {
    return compact ? null : (
      <Card>
        <p className="flex items-center gap-2 text-heading">
          <DuoIcon name="bell" tone="sun" size={28} className="anim-ring text-navy" />
          تذكير يومي
        </p>
        <p className="mt-1 text-muted">هالمتصفح ما يدعم الإشعارات. على الآيفون: ثبّتي التطبيق من سفاري (iOS 16.4 أو أحدث).</p>
      </Card>
    );
  }

  return (
    <Card className="hero-glow" >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="flex items-center gap-2 text-heading">
          <DuoIcon name="bell" tone="sun" size={28} className="anim-ring text-navy" />
          تذكير يومي بالنادي
        </p>
          <p className="text-muted">{r?.enabled ? 'مفعّل — بنحمّسك كل يوم 💪' : 'رسالة خفيفة دم تحمسك تقومين النادي 😄'}</p>
        </div>
        {r?.enabled && (
          <span className="inline-flex items-center gap-1 rounded-full bg-success-bg px-2.5 py-0.5 text-caption font-semibold text-success">
            <Icon name="check" size={14} /> مفعّل
          </span>
        )}
      </div>

      <div className="mt-3">
        <Preview name={name} at={at} />
      </div>

      <label className="mt-3 block font-semibold">
        الساعة
        <select
          value={at}
          onChange={(e) => void change(Number(e.target.value), days)}
          className="mt-1 block min-h-tap w-full rounded-lg border-2 border-line bg-surface px-3"
        >
          {SLOTS.map((a) => (
            <option key={a} value={a}>
              {timeLabel(Math.floor(a / 60), a % 60)}
            </option>
          ))}
        </select>
      </label>
      <div className="mt-3">
        <p className="text-caption text-muted">لو خلصتي تمرينك قبل الوقت، ما نزعجك ذاك اليوم 😉</p>
      </div>

      <div className={cx('mt-3 flex flex-wrap gap-2', compact && 'flex-col')}>
        {r?.enabled ? (
          <>
            <Button
              variant="secondary"
              icon="sound"
              disabled={busy}
              onClick={() =>
                void sendTestReminder().then((ok) =>
                  toast({ message: ok ? 'أرسلنا لك إشعار تجربة 📩' : 'ما وصل — جربي تفعّلينه مرة ثانية', icon: ok ? 'check' : 'info' }),
                )
              }
            >
              جربي الإشعار الحين
            </Button>
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() =>
                void disableReminders().then(() => updateSettings({ reminder: { enabled: false, hour: Math.floor(at / 60), minute: at % 60, days } }).then(() => toast({ message: 'وقفنا التذكير' })))
              }
            >
              إيقاف التذكير
            </Button>
          </>
        ) : (
          <>
            <Button size="lg" block icon="sound" loading={busy} onClick={() => void enable()}>
              فعّلي التذكير اليومي 🔔
            </Button>
            {onDismiss && (
              <Button variant="ghost" block onClick={onDismiss}>
                لا شكرًا
              </Button>
            )}
          </>
        )}
      </div>
      <p className="mt-2 text-caption text-muted">للتذكير بس نحفظ في الخادم: الساعة، واسمك الأول، وعنوان الإشعار. تمارينك وصحتك تبقى في جوالك.</p>
    </Card>
  );
}

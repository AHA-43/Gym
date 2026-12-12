import { updateSettings } from '../db/repo';
import type { Settings } from '../db/schema';
import { disableReminders, enableReminders } from '../lib/push';
import { pausedDays } from '../logic/pause';
import { DuoIcon } from './DuoIcon';
import { useToast } from './Toast';
import { Button, Card, Num } from './ui';

/** Start / end the break. Reminders are switched off server-side while paused and restored on return. */
export function useVacation(settings: Settings, today: string) {
  const toast = useToast();
  const start = async () => {
    const r = settings.reminder;
    const reminderWas = r?.enabled ? { hour: r.hour, minute: r.minute, days: r.days } : undefined;
    if (reminderWas) await disableReminders();
    await updateSettings({
      pause: { since: today, reminderWas },
      reminder: r ? { ...r, enabled: false } : r,
    });
    toast({ message: 'استمتعي بإجازتك — تقدمك محفوظ' });
  };
  const end = async () => {
    const p = settings.pause;
    if (!p) return;
    const patch: Partial<Settings> = { pause: undefined };
    if (p.reminderWas) {
      const res = await enableReminders({ ...p.reminderWas, name: settings.name?.trim() || 'اسما' });
      if (res === 'ok') patch.reminder = { enabled: true, ...p.reminderWas };
    }
    await updateSettings(patch);
    toast({ message: 'حمدلله على السلامة! نكمل من وين وقفتي' });
  };
  return { start, end };
}

/** Replaces the training card on Today while on a break. */
export function VacationCard({ settings, today }: { settings: Settings; today: string }) {
  const { end } = useVacation(settings, today);
  const n = settings.pause ? pausedDays(settings.pause.since, today) : 0;
  return (
    <Card className="hero-glow text-center">
      <span className="gradient-tile anim-pop mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full text-navy">
        <DuoIcon name="palm" tone="sun" size={36} />
      </span>
      <h2 className="mt-2 text-title">وضع الإجازة</h2>
      <p className="text-muted">
        {n === 0 ? (
          'بدأت إجازتك اليوم.'
        ) : n === 1 ? (
          'يوم واحد من الراحة.'
        ) : (
          <>
            راحة من <Num>{n}</Num> أيام.
          </>
        )}{' '}
        تقدمك وإنجازاتك محفوظة، والتذكيرات واقفة، وما فيه شي فاتك.
      </p>
      <p className="mt-1 text-muted">لما ترجعين، نكمل من نفس الأسبوع بالضبط.</p>
      <Button size="lg" block className="mt-3" icon="check" onClick={() => void end()}>
        رجعت، يلا نكمل
      </Button>
    </Card>
  );
}

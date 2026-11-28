import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { DAYS } from '../data/days';
import { getActiveSession } from '../db/repo';
import { db, type Settings } from '../db/schema';
import { useProgram, useToday } from '../hooks/useApp';
import { pick } from '../logic/achievements';
import { cycleStatus } from '../logic/cycle';
import { dayIdForDate } from '../logic/program';
import { useStartWorkout } from './DayPreview';
import { Sparkles } from './motivation';
import { Button } from './ui';

const OPENERS = (n: string) => [
  `كسري الحديد يا ${n} 💪`,
  `اليوم يومك يا ${n} ✨`,
  `قوتك تكبر كل أسبوع يا ${n} 🌸`,
  `يلا يا ${n}، نخليها حصة حلوة 💕`,
  `${n} البطلة رجعت 👑`,
  `خطوة خطوة يا ${n}، وأنتِ قدها 💗`,
];

/**
 * Welcome moment on every app open (once per tab session): her name is typed
 * out, then a motivating line that fits today, and a one-tap way into the day.
 */
export function WelcomeSplash({ settings, onClose }: { settings: Settings; onClose: () => void }) {
  const nav = useNavigate();
  const today = useToday();
  const prog = useProgram(settings, today);
  const week = prog?.week ?? 1;
  const start = useStartWorkout(settings, today, week);
  const btnRef = useRef<HTMLButtonElement>(null);
  const name = settings.name?.trim() || 'اسما';
  const data = useLiveQuery(async () => {
    const [active, todaySessions, periods] = await Promise.all([
      getActiveSession(),
      db.sessions.where('date').equals(today).toArray(),
      db.periods.toArray(),
    ]);
    return { active, doneToday: todaySessions.some((s) => s.status === 'done'), periods };
  }, [today]);
  const opener = useMemo(() => pick(OPENERS(name), Date.now() / 1000), [name]);

  useEffect(() => {
    btnRef.current?.focus({ focusVisible: false } as FocusOptions);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const dayId = dayIdForDate(today);
  const status = prog?.status.kind;
  const onPeriod = !!settings.cycleTracking && !!data && cycleStatus(data.periods, today).onPeriod;

  let line = 'جاهزة؟';
  let cta = 'يلا ندخل 💕';
  let action: () => void = onClose;
  if (settings.pause) {
    line = 'إجازة سعيدة! نكمل لما ترجعين 🌴';
  } else if (data?.active) {
    line = 'تمرينك ينتظرك — نكمل من وين وقفتي؟';
    cta = 'نكمل التمرين 💪';
    action = () => {
      onClose();
      nav('/workout');
    };
  } else if (data?.doneToday) {
    line = 'خلصتي تمرين اليوم! فخورين فيك 👑';
  } else if (status === 'not-started') {
    line = 'البرنامج قرّب يبدأ — جهّزي حماسك ✨';
  } else if (dayId && dayId !== 'D' && status !== 'finished') {
    line = onPeriod ? `اليوم ${DAYS[dayId].nameAr} — خذيها بهدوء 🌸` : `مستعدة لتمرين اليوم؟ ${DAYS[dayId].nameAr}`;
    cta = 'يلا نبدأ! 💪';
    action = () => {
      onClose();
      void start(dayId, onPeriod);
    };
  } else if (dayId === 'D' && status !== 'finished') {
    line = 'يوم الكارديو! قلبك بيشكرك 💗';
    cta = 'يلا الكارديو 🏃‍♀️';
    action = () => {
      onClose();
      void start('D');
    };
  } else if (!dayId) {
    line = 'يوم راحة — امشي شوي ودلّعي نفسك 🌸';
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`هلا ${name}`}
      className="anim-screen fixed inset-0 z-[80] flex flex-col overflow-hidden"
      style={{
        background:
          'radial-gradient(80% 60% at 85% 10%, rgb(var(--c-pink-100)) 0%, transparent 70%), radial-gradient(80% 60% at 10% 90%, rgb(var(--c-blue-100)) 0%, transparent 70%), rgb(var(--c-bg))',
      }}
    >
      {['💗', '✨', '🌸', '💕', '✨'].map((h, i) => (
        <span key={i} aria-hidden="true" className="float-heart text-title" style={{ insetInlineStart: `${12 + i * 18}%`, animationDelay: `${i * 0.6}s` }}>
          {h}
        </span>
      ))}
      <div className="safe-top mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <Sparkles className="h-12 w-20" />
        <p className="text-heading text-muted">هلا والله</p>
        <h1 className="text-[3.25rem] font-bold leading-tight text-pink-ink">
          <span className="typing">{name}</span> <span aria-hidden="true">💗</span>
        </h1>
        <p className="anim-cheer text-title" style={{ animationDelay: '1.2s' }}>
          {opener}
        </p>
        <p className="text-heading font-normal text-muted">{line}</p>
      </div>
      <div className="safe-bottom mx-auto w-full max-w-xl space-y-2 px-6">
        <Button ref={btnRef} size="lg" block onClick={action}>
          {cta}
        </Button>
        {action !== onClose && (
          <Button variant="ghost" block onClick={onClose}>
            الصفحة الرئيسية
          </Button>
        )}
      </div>
    </div>,
    document.body,
  );
}

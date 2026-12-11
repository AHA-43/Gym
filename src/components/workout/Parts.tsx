import { useNavigate } from 'react-router-dom';
import { Button, cx, Num } from '../ui';
import { Icon, type IconName } from '../Icon';

export function NavButton({ to, label }: { to: string; label: string }) {
  const nav = useNavigate();
  return (
    <Button size="lg" onClick={() => nav(to)}>
      {label}
    </Button>
  );
}


export function Secondary({ icon, label, onClick, tone }: { icon: IconName; label: string; onClick: () => void; tone?: 'pink' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'pressable flex min-h-tap flex-col items-center justify-center rounded-lg py-1 text-caption font-semibold hover:bg-bg',
        tone === 'pink' ? 'text-pink-ink' : 'text-navy',
      )}
    >
      <Icon name={icon} size={22} />
      {label}
    </button>
  );
}

export function SecondaryLink({ href, icon, label }: { href: string; icon: IconName; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="pressable flex min-h-tap flex-col items-center justify-center rounded-lg py-1 text-caption font-semibold text-navy hover:bg-bg"
    >
      <Icon name={icon} size={22} />
      {label}
      <span className="sr-only">فيديو الشرح على يوتيوب</span>
    </a>
  );
}

/** «تعرّفي على الجهاز» — first time on a machine. */
export function LearnCard({ onSettings, hasSettings }: { onSettings: () => void; hasSettings: boolean }) {
  return (
    <section className="mt-4 rounded-xl border-2 border-blue-300 bg-surface p-4 shadow-soft" aria-labelledby="learn-title">
      <h2 id="learn-title" className="flex items-center gap-2 text-heading">
        <Icon name="star" className="text-pink-ink" /> تعرّفي على الجهاز
      </h2>
      <p className="mb-3 text-muted">أول مرة؟ ولا يهمك، نمشي خطوة خطوة.</p>
      <ol className="space-y-3">
        <li className="flex gap-3">
          <StepNum n={1} />
          <div className="flex-1">
            <p className="font-semibold">اضبطي المقعد والوسادة</p>
            <p className="text-caption text-muted">شوفي «ضبط الجهاز والجلسة» تحت — يقولك وين الكتف والركبة والمقعد.</p>
            <Button variant={hasSettings ? 'ghost' : 'secondary'} className="mt-1" icon={hasSettings ? 'check' : 'settings'} onClick={onSettings}>
              {hasSettings ? 'انحفظت الإعدادات' : 'احفظي إعدادات الجهاز'}
            </Button>
          </div>
        </li>
        <li className="flex gap-3">
          <StepNum n={2} />
          <p className="flex-1">
            <span className="font-semibold">جولة خفيفة جدًا × <Num>15</Num></span> عشان تتعلمين الحركة.
          </p>
        </li>
        <li className="flex gap-3">
          <StepNum n={3} />
          <p className="flex-1">بعدها اختاري وزن تسوين فيه <Num>12</Num> تكرار وتحسين إنك تقدرين <Num>3</Num> زيادة.</p>
        </li>
      </ol>
    </section>
  );
}

const StepNum = ({ n }: { n: number }) => (
  <span className="num inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-pink-100 font-bold text-pink-ink">{n}</span>
);

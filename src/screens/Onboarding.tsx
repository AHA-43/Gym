import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon, type IconName } from '../components/Icon';
import { Illustration } from '../archive/Illustration';
import { AccountCard } from '../components/AccountCard';
import { BottomSheet } from '../components/BottomSheet';
import { Button } from '../components/ui';
import { updateSettings } from '../db/repo';
import { useIsStandalone, useSettings } from '../hooks/useApp';

/** First run: ≤ 4 short, skippable screens. */
export default function Onboarding() {
  const nav = useNavigate();
  const settings = useSettings();
  const standalone = useIsStandalone();
  const steps = (['welcome', 'how', ...(standalone ? [] : ['install']), 'privacy'] as const).slice();
  const [i, setI] = useState(0);
  const [name, setName] = useState('اسما');
  const [loginOpen, setLoginOpen] = useState(false);
  const step = steps[i]!;
  const last = i === steps.length - 1;

  // Navigate only once the stored flag is visible, so the app shell doesn't bounce back here.
  useEffect(() => {
    if (settings?.onboarded) nav('/', { replace: true });
  }, [settings?.onboarded, nav]);
  const finish = async () => {
    try {
      sessionStorage.setItem('khotati-welcomed', '1');
    } catch {
      /* ignore */
    }
    await updateSettings({ onboarded: true, name: name.trim() || 'اسما' });
  };
  const next = () => (last ? void finish() : setI(i + 1));

  return (
    <main id="main" className="safe-top mx-auto flex min-h-dvh max-w-xl flex-col px-5 pb-4">
      <div className="flex items-center justify-between pt-2">
        <div className="flex gap-1.5" role="img" aria-label={`الخطوة ${i + 1} من ${steps.length}`}>
          {steps.map((_, k) => (
            <span key={k} className={`h-2 rounded-full transition-all duration-base ${k === i ? 'w-6 bg-pink-ink' : 'w-2 bg-[#C9D2E0]'}`} />
          ))}
        </div>
        <Button variant="ghost" onClick={() => void finish()}>
          تخطي
        </Button>
      </div>

      <section key={step} className="anim-screen flex flex-1 flex-col justify-center gap-5 py-6" aria-live="polite">
        {step === 'welcome' && (
          <>
            <Illustration name="hip-thrust" className="mx-auto w-full max-w-xs rounded-xl" />
            <h1 className="text-display">هلا! هذي خطتي</h1>
            <ul className="space-y-3">
              <Line icon="lift" text="كل يوم تعرفين وش تسوين، على أي جهاز، وبأي وزن." />
              <Line icon="check" text="تسجلين الجولة بضغطة وحدة." />
              <Line icon="chart" text="وتشوفين قوتك تزيد أسبوع بعد أسبوع." />
            </ul>
            <label className="block font-semibold">
              وش نسميك؟ <span className="text-caption font-normal text-muted">(اختياري)</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="given-name"
                maxLength={20}
                placeholder="اسمك الأول"
                className="mt-1 block min-h-tap-lg w-full rounded-lg border-2 border-line bg-surface px-3 text-heading"
              />
            </label>
          </>
        )}
        {step === 'how' && (
          <>
            <h1 className="text-title">كيف يشتغل البرنامج؟</h1>
            <p className="text-muted">ما فيه أيام ثابتة. أي يوم تروحين فيه النادي، نحسبه التمرين اللي بعده بالترتيب.</p>
            <ol className="space-y-2">
              {(['الأول', 'الثاني', 'الثالث', 'الرابع'] as const).map((o, i) => (
                <li key={o} className="flex items-center gap-3 rounded-xl bg-surface p-3 shadow-soft">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-ink">
                    {i + 1}
                  </span>
                  <span className="font-semibold">يوم التمرين {o}</span>
                </li>
              ))}
            </ol>
            <p className="rounded-lg bg-blue-100 p-3 text-blue-ink">
              بعد الرابع تبدين أسبوع جديد. 12 أسبوع على 3 مراحل، وأسبوع 13 خفيف. المهم تكملين.
            </p>
          </>
        )}
        {step === 'install' && (
          <>
            <h1 className="text-title">حطيه على الشاشة الرئيسية</h1>
            <p className="text-muted">عشان يفتح بسرعة مثل أي تطبيق، ويشتغل حتى بدون نت في النادي.</p>
            <ol className="space-y-3">
              <InstallStep n={1} icon="share" text="اضغطي زر المشاركة تحت في سفاري" />
              <InstallStep n={2} icon="addSquare" text="اختاري «إضافة إلى الشاشة الرئيسية»" />
              <InstallStep n={3} icon="check" text="اضغطي «إضافة»، وافتحيه من أيقونة خطتي" />
            </ol>
          </>
        )}
        {step === 'privacy' && (
          <>
            <span className="gradient-tile mx-auto inline-flex h-20 w-20 items-center justify-center rounded-full text-blue-ink">
              <Icon name="lock" size={40} />
            </span>
            <h1 className="text-center text-title">بياناتك لك بس</h1>
            <p className="text-center text-heading font-normal">
              كل اللي تسجلينه يبقى في جوالك، وتقدرين تسوين حساب اختياري يحفظه لك. بدون تتبع.
            </p>
            <p className="text-center text-caption text-muted">من «المزيد ← الإعدادات» تسوين حساب أو تاخذين نسخة احتياطية.</p>
          </>
        )}
      </section>

      {i === 0 && (
        <p className="pb-2 text-center">
          <button type="button" className="min-h-tap font-semibold text-blue-ink underline" onClick={() => setLoginOpen(true)}>
            عندي حساب — رجّعي بياناتي
          </button>
        </p>
      )}
      <BottomSheet open={loginOpen} onClose={() => setLoginOpen(false)} title="دخول لحسابك">
        {settings ? <AccountCard settings={settings} initialMode="in" /> : null}
      </BottomSheet>
      <div className="safe-bottom flex gap-3">
        {i > 0 && (
          <Button variant="secondary" size="lg" onClick={() => setI(i - 1)} icon="back" aria-label="رجوع">
            <span className="sr-only">رجوع</span>
          </Button>
        )}
        <Button size="lg" block onClick={next} iconEnd={last ? undefined : 'next'}>
          {i === 0 ? 'يلا نبدأ' : last ? 'تمام، يلا!' : 'التالي'}
        </Button>
      </div>
    </main>
  );
}

function Line({ icon, text }: { icon: IconName; text: string }) {
  return (
    <li className="flex items-center gap-3 text-heading font-normal">
      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-pink-100 text-pink-ink">
        <Icon name={icon} />
      </span>
      {text}
    </li>
  );
}

function InstallStep({ n, icon, text }: { n: number; icon: IconName; text: string }) {
  return (
    <li className="flex items-center gap-3 rounded-xl bg-surface p-3 shadow-soft">
      <span className="num inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-ink">
        {n}
      </span>
      <span className="flex-1 font-semibold">{text}</span>
      <Icon name={icon} className="text-blue-ink" />
    </li>
  );
}

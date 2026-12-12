import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { createPortal } from 'react-dom';
import { DuoIcon, DuoTile, type DuoName, type DuoTone } from './DuoIcon';
import { Sparkles } from './motivation';
import { Button, cx } from './ui';

interface Slide {
  title: string;
  body: string;
  img?: string;
  icon: DuoName;
  points?: readonly (readonly [DuoName, DuoTone, string])[];
}

const SLIDES = (name: string): Slide[] => [
  {
    title: `هلا ${name}`,
    icon: 'heart',
    body: 'خليني أوريك التطبيق بدقيقة وحدة — بعدها كل شي بيكون واضح وسهل.',
    points: [
      ['sun', 'sun', 'اليوم: وش تسوين اليوم'],
      ['dumbbell', 'pink', 'التمرين: خطوة بخطوة'],
      ['flower', 'pink', 'صحتي: طاقتك، موية، ودورتك'],
      ['trophy', 'sun', 'التقدم: قوتك تزيد'],
    ],
  },
  {
    title: 'صفحة اليوم',
    icon: 'sun',
    body: 'تعرف يومك لحالها: تمرين، كارديو، أو راحة. قولي لنا كيف طاقتك، واضغطي «ابدئي التمرين».',
    img: '/tour/2-today.jpg',
  },
  {
    title: 'أول مرة على جهاز؟',
    icon: 'gear',
    body: 'نوريك كيف تضبطين المقعد على جسمك (وين الكتف والركبة)، واحفظي رقم المقعد عشان المرة الجاية.',
    img: '/tour/3-learn.jpg',
  },
  {
    title: 'سجلي الجولة بضغطة',
    icon: 'checklist',
    body: 'الوزن والتكرار جاهزة لك. سويتي الجولة؟ اضغطي «تم» بس. تحت: فيديو، بدّلي (لو الجهاز مشغول أو ما تبغينه)، أحس بألم، والمزيد.',
    img: '/tour/4-workout.jpg',
  },
  {
    title: 'خذي راحتك',
    icon: 'timer',
    body: 'المؤقت يبدأ لحاله ويعطيك نصيحة صغيرة. وغلطتي؟ «تراجعي» تحت ترجّع الجولة.',
    img: '/tour/5-rest.jpg',
  },
  {
    title: 'صحتي ودورتي',
    icon: 'flower',
    body: 'سجلي طاقتك وأكواب الموية. ولو تبين، فعّلي «دورتي» — خاصة بالكامل ومحفوظة في جوالك بس.',
    img: '/tour/7-health.jpg',
  },
  {
    title: 'إنجازاتك',
    icon: 'trophy',
    body: 'كل جهد يتحسب لك. وتلقين هذا الدليل في «المزيد ← لك» متى ما بغيتي.',
    img: '/tour/9-badges.jpg',
  },
];

/** First-time guided tour (swipeable, skippable, keyboard-accessible). */
export function Tour({ name, onDone }: { name: string; onDone: () => void }) {
  const slides = SLIDES(name);
  const [i, setI] = useState(0);
  const last = i === slides.length - 1;
  const s = slides[i]!;
  const nextRef = useRef<HTMLButtonElement>(null);
  const touch = useRef<number | null>(null);

  useEffect(() => {
    nextRef.current?.focus({ focusVisible: false } as FocusOptions);
  }, [i]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDone();
      if (e.key === 'ArrowLeft') setI((x) => Math.min(slides.length - 1, x + 1));
      if (e.key === 'ArrowRight') setI((x) => Math.max(0, x - 1));
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onDone, slides.length]);

  const onTouchStart = (e: TouchEvent) => (touch.current = e.touches[0]?.clientX ?? null);
  const onTouchEnd = (e: TouchEvent) => {
    const x = e.changedTouches[0]?.clientX;
    if (touch.current === null || x === undefined) return;
    const dx = x - touch.current;
    touch.current = null;
    if (dx < -60) setI((v) => Math.min(slides.length - 1, v + 1));
    if (dx > 60) setI((v) => Math.max(0, v - 1));
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="جولة سريعة في التطبيق"
      className="anim-screen fixed inset-0 z-[85] flex flex-col"
      style={{
        background:
          'radial-gradient(80% 50% at 90% 0%, rgb(var(--c-pink-100)) 0%, transparent 70%), radial-gradient(70% 50% at 0% 100%, rgb(var(--c-blue-100)) 0%, transparent 70%), rgb(var(--c-bg))',
      }}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="safe-top mx-auto flex w-full max-w-xl items-center justify-between px-4 pt-2">
        <div className="flex gap-1.5" role="img" aria-label={`الخطوة ${i + 1} من ${slides.length}`}>
          {slides.map((_, k) => (
            <span
              key={k}
              className={cx('h-2 rounded-full transition-all duration-base', k === i ? 'w-6 bg-pink-ink' : 'w-2 bg-[#E7C5D1]')}
            />
          ))}
        </div>
        <Button variant="ghost" onClick={onDone}>
          تخطي الجولة
        </Button>
      </div>

      <div
        key={i}
        tabIndex={0}
        aria-label={s.title}
        className="anim-screen mx-auto flex w-full max-w-xl flex-1 flex-col items-center gap-3 overflow-y-auto px-6 pb-2 text-center outline-none"
      >
        {s.img ? (
          <img
            src={s.img}
            alt=""
            className="mt-2 max-h-[46dvh] w-auto rounded-[22px] border-[5px] border-navy shadow-lift"
            loading="eager"
          />
        ) : (
          <div className="mt-10 flex flex-col items-center">
            <Sparkles className="h-14 w-24" />
            <span className="medal mt-2 inline-flex h-24 w-24 items-center justify-center rounded-full text-white">
              <DuoIcon name="heart" tone="pink" size={56} className="text-white" />
            </span>
          </div>
        )}
        <h2 className="mt-1 flex items-center gap-2 text-title text-pink-ink">
          {s.img && <DuoTile name={s.icon} size="sm" />}
          {s.title}
        </h2>
        <p className="text-heading font-normal">{s.body}</p>
        {s.points && (
          <ul className="mt-1 w-full space-y-2 text-start">
            {s.points.map(([ic, tn, pt], k) => (
              <li
                key={pt}
                className="tour-point flex items-center gap-3 rounded-xl bg-surface p-3 font-semibold shadow-soft"
                style={{ animationDelay: `${120 + k * 90}ms` }}
              >
                <DuoTile name={ic} tone={tn} size="sm" />
                {pt}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="safe-bottom mx-auto flex w-full max-w-xl gap-3 px-6 pt-2">
        {i > 0 && (
          <Button variant="secondary" size="lg" icon="back" onClick={() => setI(i - 1)} aria-label="السابق">
            <span className="sr-only">السابق</span>
          </Button>
        )}
        <Button ref={nextRef} size="lg" block iconEnd={last ? undefined : 'next'} onClick={() => (last ? onDone() : setI(i + 1))}>
          {last ? 'يلا نبدأ! 💪' : i === 0 ? 'وريني 👀' : 'التالي'}
        </Button>
      </div>
    </div>,
    document.body,
  );
}

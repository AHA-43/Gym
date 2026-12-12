import { useNavigate } from 'react-router-dom';
import { Button, cx, Num } from '../ui';
import { Icon, type IconName } from '../Icon';
import { BottomSheet } from '../BottomSheet';
import { HowTo, SetupGuideView, VideoLink } from '../HowTo';
import { ExerciseMedia } from '../ExerciseMedia';
import { embedUrl } from '../../lib/youtube';
import type { ExerciseDef } from '../../data/types';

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
            <Button
              variant={hasSettings ? 'ghost' : 'secondary'}
              className="mt-1"
              icon={hasSettings ? 'check' : 'settings'}
              onClick={onSettings}
            >
              {hasSettings ? 'انحفظت الإعدادات' : 'احفظي إعدادات الجهاز'}
            </Button>
          </div>
        </li>
        <li className="flex gap-3">
          <StepNum n={2} />
          <p className="flex-1">
            <span className="font-semibold">
              جولة خفيفة جدًا × <Num>15</Num>
            </span>{' '}
            عشان تتعلمين الحركة.
          </p>
        </li>
        <li className="flex gap-3">
          <StepNum n={3} />
          <p className="flex-1">
            بعدها اختاري وزن تسوين فيه <Num>12</Num> تكرار وتحسين إنك تقدرين <Num>3</Num> زيادة.
          </p>
        </li>
      </ol>
    </section>
  );
}

const StepNum = ({ n }: { n: number }) => (
  <span className="num inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-pink-100 font-bold text-pink-ink">{n}</span>
);

export type SheetName = 'none' | 'machine' | 'busy' | 'pain' | 'order' | 'more' | 'howto' | 'confirm' | 'zoom' | 'video';

/** Thumb zone: the secondary row + ONE primary action (log / finish learning / next exercise). */
export function ThumbBar(p: {
  gymFocus: boolean;
  ownVideo: boolean;
  videoHref: string;
  firstTime: boolean;
  complete: boolean;
  setIndex: number;
  weightLabel: string;
  reps: number;
  onSheet: (n: SheetName) => void;
  onLearnDone: () => void;
  onNext: () => void;
  onLog: () => void;
}) {
  return (
    <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto max-w-xl px-3 pt-2">
        <div className={cx('mb-2 grid gap-1', p.gymFocus ? 'grid-cols-1' : 'grid-cols-4')}>
          {p.gymFocus ? null : p.ownVideo ? (
            <Secondary icon="play" label="فيديوي" onClick={() => p.onSheet('video')} />
          ) : (
            <SecondaryLink href={p.videoHref} icon="play" label="فيديو" />
          )}
          {!p.gymFocus && <Secondary icon="swap" label="بدّلي" onClick={() => p.onSheet('busy')} />}
          <Secondary icon="heart" label="أحس بألم" onClick={() => p.onSheet('pain')} tone="pink" />
          {!p.gymFocus && <Secondary icon="more" label="المزيد" onClick={() => p.onSheet('more')} />}
        </div>
        {p.firstTime ? (
          <Button size="lg" block icon="check" onClick={p.onLearnDone}>
            خلصت الجولة الخفيفة
          </Button>
        ) : p.complete ? (
          <Button size="lg" block iconEnd="next" onClick={p.onNext}>
            التمرين الجاي
          </Button>
        ) : (
          <Button
            size="lg"
            block
            onClick={(e) => {
              const el = e.currentTarget;
              el.classList.remove('done-flash');
              void el.offsetWidth;
              el.classList.add('done-flash');
              p.onLog();
            }}
            className="text-title"
            aria-label={`تم — سجّلي الجولة ${p.setIndex + 1}: ${p.weightLabel} كجم × ${p.reps}`}
          >
            <Icon name="check" size={28} />
            تم
            <span className="text-body font-normal opacity-80">
              · الجولة <Num>{p.setIndex + 1}</Num>
            </span>
          </Button>
        )}
      </div>
    </div>
  );
}

/** Video / animated-zoom / how-to sheets for the current exercise. */
export function InfoSheets({
  sheet,
  onClose,
  ex,
  videoId,
}: {
  sheet: SheetName;
  onClose: () => void;
  ex: ExerciseDef;
  videoId: string | null | undefined;
}) {
  return (
    <>
      <BottomSheet open={sheet === 'video'} onClose={onClose} title={`فيديو: ${ex.nameAr}`}>
        {videoId && sheet === 'video' && (
          <div className="aspect-video w-full overflow-hidden rounded-xl bg-ink">
            <iframe
              src={embedUrl(videoId)}
              title={`فيديو ${ex.nameAr}`}
              className="h-full w-full"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        )}
        <p className="mt-2 text-caption text-muted">تقدرين تغيّرين الفيديو من «إعدادات الجهاز».</p>
      </BottomSheet>
      <BottomSheet open={sheet === 'zoom'} onClose={onClose} title={ex.nameAr}>
        <ExerciseMedia
          id={ex.id}
          name={ex.illustration}
          title={`رسمة متحركة: ${ex.nameAr}`}
          className="w-full rounded-xl"
          animate
          muscles
        />
        <p className="mt-2 text-center text-caption text-muted">الحركة من البداية للنهاية — والسهم يوضح الاتجاه</p>
        <div className="my-3 flex justify-center">
          <VideoLink ex={ex} />
        </div>
        <h3 className="mb-2 text-heading">ضبط الجهاز والجلسة</h3>
        <SetupGuideView ex={ex} />
      </BottomSheet>
      <BottomSheet open={sheet === 'howto'} onClose={onClose} title={ex.nameAr}>
        <HowTo ex={ex} />
      </BottomSheet>
    </>
  );
}

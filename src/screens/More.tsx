import { useNavigate } from 'react-router-dom';
import type { DuoName, DuoTone } from '../components/DuoIcon';
import { Screen } from '../components/TabBar';
import { Card, RowLink, SectionTitle } from '../components/ui';
import { DISCLAIMER } from '../data/guide';
import { findExercise } from '../data/exercises';
import { HOME_EXERCISES } from '../data/home';
import { allAttributions } from '../data/photoCredits';
import { updateSettings } from '../db/repo';

export const FOR_YOU_PAGES: readonly { slug: string; title: string; subtitle: string; icon: DuoName; tone?: DuoTone }[] = [
  { slug: 'guide', title: 'كيف تستخدمين التطبيق', subtitle: 'الدليل خطوة بخطوة', icon: 'book', tone: 'pink' },
  { slug: 'bag', title: 'شنطة النادي', subtitle: 'لا تنسين شي', icon: 'bag', tone: 'pink' },
  { slug: 'girls', title: 'نصايح للبنات في النادي', subtitle: 'لبس، آداب، ثقة', icon: 'flower', tone: 'pink' },
];

export const INFO_PAGES: readonly { slug: string; title: string; subtitle: string; icon: DuoName; tone?: DuoTone }[] = [
  { slug: 'inbody', title: 'نتيجة InBody', subtitle: 'وش تقول النتيجة؟', icon: 'scale' },
  { slug: 'goals', title: 'الأهداف والتوقعات', subtitle: 'أسبوع 6 وأسبوع 12', icon: 'target', tone: 'sun' },
  { slug: 'phases', title: 'خطة 12 أسبوع', subtitle: '3 مراحل', icon: 'map' },
  { slug: 'week', title: 'الجدول الأسبوعي', subtitle: 'أيام الأوزان والكارديو والراحة', icon: 'calendar' },
  { slug: 'why', title: 'ليش هالتمارين؟', subtitle: 'البرنامج مبني على الفحص', icon: 'sparkle', tone: 'pink' },
  { slug: 'rules', title: 'قواعد الأوزان', subtitle: 'متى تزيدين ومتى تثبّتين', icon: 'dumbbell' },
  { slug: 'warmup', title: 'الإحماء والتمدد', subtitle: 'والراحة بين الجولات', icon: 'flame', tone: 'sun' },
  { slug: 'cardio', title: 'يوم الكارديو', subtitle: 'التمرين الرابع', icon: 'run', tone: 'mint' },
  { slug: 'busy', title: 'لو الجهاز مشغول', subtitle: 'جدول البدائل', icon: 'gear' },
  { slug: 'nutrition', title: 'السعرات والماكروز', subtitle: 'وتقسيم الوجبة باليد', icon: 'bowl', tone: 'mint' },
  { slug: 'meals', title: 'أمثلة وجبات', subtitle: 'يوم تمرين ويوم راحة', icon: 'apple', tone: 'pink' },
  { slug: 'substitutions', title: 'جدول البدائل (أكل)', subtitle: 'بدّلي صنف بصنف', icon: 'avocado', tone: 'mint' },
  { slug: 'steps', title: '8 خطوات للهدف', subtitle: 'اللي يوصلك', icon: 'checklist' },
  { slug: 'tips', title: 'نصائح عامة', subtitle: 'ومتى توقفين فورًا', icon: 'shield', tone: 'sun' },
];

const PILATES_EN: Record<string, string> = { 'pilates-reformer': 'Reformer Pilates', 'pilates-mat': 'Mat Pilates' };

export default function More() {
  const nav = useNavigate();
  return (
    <Screen title="المزيد">
      <SectionTitle duo="heart">لك</SectionTitle>
      <Card className="mb-4 p-2">
        {FOR_YOU_PAGES.map((p) => (
          <RowLink
            key={p.slug}
            duo={p.icon}
            tone={p.tone}
            title={p.title}
            subtitle={p.subtitle}
            onClick={() => nav(`/more/info/${p.slug}`)}
          />
        ))}
        <RowLink
          duo="map"
          tone="pink"
          title="الجولة السريعة"
          subtitle="شوفي جولة التطبيق مرة ثانية"
          onClick={() => void updateSettings({ tourSeen: false })}
        />
      </Card>
      <Card className="p-2">
        <RowLink
          duo="palm"
          tone="sun"
          title="تمرين البيت"
          subtitle="بدون أجهزة، للأيام اللي ما تروحين فيها النادي"
          onClick={() => nav('/home-workout')}
        />
        <RowLink
          duo="muscle"
          tone="pink"
          title="كل التمارين والبدائل"
          subtitle="الشرح والأوزان والأهداف"
          onClick={() => nav('/more/exercises')}
        />
      </Card>
      <SectionTitle duo="book" tone="blue">
        اقري في البيت
      </SectionTitle>
      <Card className="p-2">
        {INFO_PAGES.map((p) => (
          <RowLink
            key={p.slug}
            duo={p.icon}
            tone={p.tone}
            title={p.title}
            subtitle={p.subtitle}
            onClick={() => nav(`/more/info/${p.slug}`)}
          />
        ))}
      </Card>
      <SectionTitle duo="phone" tone="blue">
        التطبيق
      </SectionTitle>
      <Card className="p-2">
        <RowLink
          duo="sparkle"
          tone="sun"
          title="التحليلات الذكية"
          subtitle="اكتشافات من بياناتك، ومحاكاة «لو غيّرتي…»"
          onClick={() => nav('/more/analytics')}
        />
        <RowLink
          duo="map"
          tone="blue"
          title="مختبر الذكاء"
          subtitle="جرّبي قرارات المحرك ببيانات تجريبية"
          onClick={() => nav('/more/smart-lab')}
        />
        <RowLink duo="gear" title="الإعدادات" subtitle="تاريخ البداية، الأصوات، النسخة الاحتياطية" onClick={() => nav('/more/settings')} />
      </Card>
      <p className="mt-6 text-center text-caption text-muted" data-testid="credits">
        صور وبيانات التمارين من{' '}
        <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noreferrer" className="underline" lang="en" dir="ltr">
          free-exercise-db
        </a>{' '}
        (ملك عام) · Exercise data from free-exercise-db (public domain).
      </p>
      <ul className="mt-2 space-y-1 text-center text-caption text-muted" lang="en" dir="ltr" data-testid="photo-credits">
        {allAttributions().map(({ id, credit }, i) => (
          <li key={`${id}-${i}`}>
            {PILATES_EN[id] ?? findExercise(id)?.nameEn ?? HOME_EXERCISES[id]?.nameEn ?? id} — photo by {credit.author},{' '}
            <a href={credit.sourceUrl} target="_blank" rel="noreferrer" className="underline">
              {credit.license}
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-1 text-center text-caption text-muted">{DISCLAIMER}</p>
      <p className="mt-1 text-center text-caption text-muted">بياناتك في جوالك، وتنحفظ في حسابك لو سوّيتيه. بدون تتبع.</p>
    </Screen>
  );
}

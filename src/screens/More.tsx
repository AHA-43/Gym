import { useNavigate } from 'react-router-dom';
import type { IconName } from '../components/Icon';
import { Screen } from '../components/TabBar';
import { Card, RowLink, SectionTitle } from '../components/ui';
import { DISCLAIMER } from '../data/guide';
import { updateSettings } from '../db/repo';

export const FOR_YOU_PAGES: readonly { slug: string; title: string; subtitle: string; icon: IconName }[] = [
  { slug: 'guide', title: 'كيف تستخدمين التطبيق', subtitle: 'الدليل خطوة بخطوة', icon: 'info' },
  { slug: 'bag', title: 'شنطة النادي 👜', subtitle: 'لا تنسين شي', icon: 'check' },
  { slug: 'girls', title: 'نصايح للبنات في النادي', subtitle: 'لبس، آداب، ثقة', icon: 'heart' },
];

export const INFO_PAGES: readonly { slug: string; title: string; subtitle: string; icon: IconName }[] = [
  { slug: 'inbody', title: 'نتيجة InBody', subtitle: 'وش تقول النتيجة؟', icon: 'chart' },
  { slug: 'goals', title: 'الأهداف والتوقعات', subtitle: 'أسبوع 6 وأسبوع 12', icon: 'star' },
  { slug: 'phases', title: 'خطة 12 أسبوع', subtitle: '3 مراحل', icon: 'list' },
  { slug: 'week', title: 'الجدول الأسبوعي', subtitle: 'أيام الأوزان والكارديو والراحة', icon: 'clock' },
  { slug: 'why', title: 'ليش هالتمارين؟', subtitle: 'البرنامج مبني على الفحص', icon: 'info' },
  { slug: 'rules', title: 'قواعد الأوزان', subtitle: 'متى تزيدين ومتى تثبّتين', icon: 'lift' },
  { slug: 'warmup', title: 'الإحماء والتمدد', subtitle: 'والراحة بين الجولات', icon: 'heart' },
  { slug: 'cardio', title: 'يوم الكارديو', subtitle: 'السبت', icon: 'steps' },
  { slug: 'busy', title: 'لو الجهاز مشغول', subtitle: 'جدول البدائل', icon: 'swap' },
  { slug: 'nutrition', title: 'السعرات والماكروز', subtitle: 'وتقسيم الوجبة باليد', icon: 'protein' },
  { slug: 'meals', title: 'أمثلة وجبات', subtitle: 'يوم تمرين ويوم راحة', icon: 'water' },
  { slug: 'substitutions', title: 'جدول البدائل (أكل)', subtitle: 'بدّلي صنف بصنف', icon: 'swap' },
  { slug: 'steps', title: '8 خطوات للهدف', subtitle: 'اللي يوصلك', icon: 'check' },
  { slug: 'tips', title: 'نصائح عامة', subtitle: 'ومتى توقفين فورًا', icon: 'alert' },
];

export default function More() {
  const nav = useNavigate();
  return (
    <Screen title="المزيد">
      <h2 className="mb-2 text-heading">لك 💗</h2>
      <Card className="mb-4 p-2">
        {FOR_YOU_PAGES.map((p) => (
          <RowLink key={p.slug} icon={p.icon} title={p.title} subtitle={p.subtitle} onClick={() => nav(`/more/info/${p.slug}`)} />
        ))}
        <RowLink icon="star" title="الجولة السريعة" subtitle="شوفي جولة التطبيق مرة ثانية" onClick={() => void updateSettings({ tourSeen: false })} />
      </Card>
      <Card className="p-2">
        <RowLink icon="lift" title="كل التمارين والبدائل" subtitle="الشرح والأوزان والأهداف" onClick={() => nav('/more/exercises')} />
      </Card>
      <SectionTitle>اقري في البيت</SectionTitle>
      <Card className="p-2">
        {INFO_PAGES.map((p) => (
          <RowLink key={p.slug} icon={p.icon} title={p.title} subtitle={p.subtitle} onClick={() => nav(`/more/info/${p.slug}`)} />
        ))}
      </Card>
      <SectionTitle>التطبيق</SectionTitle>
      <Card className="p-2">
        <RowLink icon="settings" title="الإعدادات" subtitle="تاريخ البداية، الأصوات، النسخة الاحتياطية" onClick={() => nav('/more/settings')} />
      </Card>
      <p className="mt-6 text-center text-caption text-muted">{DISCLAIMER}</p>
      <p className="mt-1 text-center text-caption text-muted">بياناتك كلها في جوالك — بدون حسابات وبدون تتبع.</p>
    </Screen>
  );
}

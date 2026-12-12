import { useState } from 'react';
import { BottomSheet } from '../components/BottomSheet';
import { LineChart, Sparkline } from '../components/Chart';
import { Icon, type IconName } from '../components/Icon';
import { ALL_DUO, DuoTile, type DuoTone } from '../components/DuoIcon';
import { PhotoCaption } from '../components/PhotoCaption';
import { ExerciseMedia } from '../components/ExerciseMedia';
import { Illustration } from '../archive/Illustration';
import exerciseMap from '../../exercise-map.json';
import { Ring } from '../components/Ring';
import { Stepper } from '../components/Stepper';
import { Screen } from '../components/TabBar';
import { useToast } from '../components/Toast';
import {
  Badge,
  Button,
  Card,
  CheckRow,
  Chip,
  Disclosure,
  EmptyState,
  IconButton,
  KgReps,
  Num,
  ProgressDots,
  SectionTitle,
  SegmentedControl,
  Skeleton,
  SwitchRow,
  T,
} from '../components/ui';
import type { IllustrationKey } from '../data/types';
import { colors } from '../styles/tokens';
import { findExercise } from '../data/exercises';
import { HOME_EXERCISES } from '../data/home';

function contrast(a: string, b: string): number {
  const lum = (h: string) => {
    const [r, g, bl] = [1, 3, 5]
      .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return Math.round(((x! + 0.05) / (y! + 0.05)) * 100) / 100;
}

const SWATCHES: { name: string; hex: string; text?: boolean }[] = [
  { name: 'navy (نص)', hex: colors.navy, text: true },
  { name: 'muted (نص ثانوي)', hex: colors.muted, text: true },
  { name: 'blue ink (نص/روابط)', hex: colors.blue.ink, text: true },
  { name: 'pink ink (نص)', hex: colors.pink.ink, text: true },
  { name: 'success', hex: colors.success.DEFAULT, text: true },
  { name: 'warning', hex: colors.warning.DEFAULT, text: true },
  { name: 'danger', hex: colors.danger.DEFAULT, text: true },
  { name: 'blue 500', hex: colors.blue[500] },
  { name: 'blue 300', hex: colors.blue[300] },
  { name: 'blue 100', hex: colors.blue[100] },
  { name: 'pink 400', hex: colors.pink[400] },
  { name: 'pink 600', hex: colors.pink[600] },
  { name: 'pink 100', hex: colors.pink[100] },
  { name: 'bg', hex: colors.bg },
];

const ILLUS: IllustrationKey[] = [
  'hip-thrust',
  'leg-curl',
  'lat-pulldown',
  'chest-press',
  'triceps-pushdown',
  'seated-cable-row',
  'shoulder-press',
  'lateral-raise',
  'biceps-curl',
  'leg-press',
  'hip-abduction',
  'close-grip-pulldown',
  'ab-crunch',
  'pallof-press',
  'high-foot-leg-press',
  'leg-curl-other',
  'seated-row-machine',
  'pec-deck',
  'reverse-pec-deck',
  'seated-dip',
  'cable-lateral-raise',
  'cable-curl',
  'leg-extension',
  'cable-hip-abduction',
  'treadmill',
  'elliptical',
  'bike',
  'home-glute-bridge',
  'home-squat',
  'home-lunge',
  'home-leg-raise',
  'home-donkey-kick',
  'home-pushup',
  'home-plank',
  'home-bird-dog',
  'home-dead-bug',
  'home-superman',
];

const illustrationOf = (id: string): IllustrationKey =>
  HOME_EXERCISES[id]?.illustration ?? findExercise(id)?.illustration ?? (id as IllustrationKey);

const ICONS: IconName[] = [
  'next',
  'back',
  'check',
  'play',
  'close',
  'plus',
  'minus',
  'clock',
  'info',
  'alert',
  'list',
  'settings',
  'swap',
  'later',
  'feather',
  'heart',
  'trophy',
  'star',
  'camera',
  'ruler',
];

export default function Styleguide() {
  const toast = useToast();
  const [seg, setSeg] = useState<'a' | 'b' | 'c'>('a');
  const [w, setW] = useState(17.5);
  const [chip, setChip] = useState<string | null>('1-2');
  const [sw, setSw] = useState(true);
  const [ck, setCk] = useState(false);
  const [sheet, setSheet] = useState(false);
  return (
    <Screen title="دليل التصميم">
      <p className="text-muted">كل المكونات والألوان في مكان واحد. النسبة = تباين النص على الأبيض (المطلوب 4.5 أو أكثر للنص).</p>

      <SectionTitle>الألوان</SectionTitle>
      <ul className="grid grid-cols-2 gap-2">
        {SWATCHES.map((s) => {
          const c = contrast(s.hex, '#FFFFFF');
          return (
            <li key={s.name} className="overflow-hidden rounded-lg bg-surface shadow-soft">
              <div className="h-12" style={{ background: s.hex }} />
              <div className="p-2 text-caption">
                <p className="font-semibold">{s.name}</p>
                <p className="num text-muted">{s.hex}</p>
                {s.text && (
                  <p className={c >= 4.5 ? 'text-success' : 'text-danger'}>
                    <Num>{c}:1</Num> {c >= 4.5 ? 'AA ✓' : 'للزينة بس'}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <SectionTitle>الخطوط</SectionTitle>
      <Card className="space-y-1">
        <p className="text-display">عرض 40/48</p>
        <p className="text-title">عنوان 24</p>
        <p className="text-heading">رأس 18</p>
        <p className="text-body">نص 16 — سطر 1.6</p>
        <p className="text-caption">تعليق 13 (أصغر حجم)</p>
        <p>
          أرقام معزولة: <Num>3 × 12</Num> · <Num>15–20</Num> · <KgReps kg="17.5" reps={12} /> · <T>من أسبوع 5: 40–45 د</T>
        </p>
      </Card>

      <SectionTitle duo="sparkle">أيقونات خطتي (Duotone)</SectionTitle>
      <p className="mb-2 text-caption text-muted">
        مرسومة خصيصًا: خط كحلي 1.8 + لمسة لون (وردي، أزرق، نعناعي، شمسي). <bdi dir="ltr">{ALL_DUO.length}</bdi> أيقونة.
      </p>
      <ul className="grid grid-cols-6 gap-2" aria-label="مجموعة الأيقونات">
        {ALL_DUO.map((n, i) => (
          <li key={n} className="flex justify-center" title={n}>
            <DuoTile name={n} size="sm" tone={(['pink', 'blue', 'mint', 'sun'] as DuoTone[])[i % 4]} />
          </li>
        ))}
      </ul>

      <SectionTitle>الأزرار</SectionTitle>
      <div className="flex flex-wrap gap-2">
        <Button size="lg">أساسي</Button>
        <Button variant="accent">مميز</Button>
        <Button variant="secondary">ثانوي</Button>
        <Button variant="ghost">شفاف</Button>
        <Button variant="danger">حذف</Button>
        <Button disabled>معطّل</Button>
        <IconButton icon="list" label="قائمة" tone="soft" />
      </div>

      <SectionTitle>الشرائح والشارات</SectionTitle>
      <div className="flex flex-wrap gap-2">
        {['0', '1-2', '3+'].map((c) => (
          <Chip key={c} tone="neutral" selected={chip === c} onClick={() => setChip(chip === c ? null : c)}>
            <Num>{c === '1-2' ? '1–2' : c}</Num>
          </Chip>
        ))}
        <Chip icon="settings">المقعد 4</Chip>
        <Chip tone="pink">وردي</Chip>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <Badge>أزرق</Badge>
        <Badge tone="pink" icon="trophy">
          رقم جديد
        </Badge>
        <Badge tone="success" icon="check">
          خلص
        </Badge>
        <Badge tone="warning">تقريبي</Badge>
        <Badge tone="neutral">محايد</Badge>
      </div>

      <SectionTitle>التحكم</SectionTitle>
      <SegmentedControl
        label="مثال"
        value={seg}
        onChange={setSeg}
        options={[
          { value: 'a', label: 'القوة' },
          { value: 'b', label: 'الجسم' },
          { value: 'c', label: 'ثالث' },
        ]}
      />
      <div className="mt-3">
        <Stepper label="الوزن" unit="كجم" value={w} onChange={setW} step={2.5} />
      </div>
      <Card className="mt-3 p-1">
        <SwitchRow label="مفتاح" description="role=switch" checked={sw} onChange={setSw} icon="sound" />
        <CheckRow label="مربع اختيار" checked={ck} onChange={setCk} />
      </Card>

      <SectionTitle>الحالة والتقدم</SectionTitle>
      <Card className="flex flex-wrap items-center gap-4">
        <ProgressDots total={3} done={1} label="جولة 2 من 3" />
        <Ring value={0.66} size={96} label="مؤقت">
          <span className="num font-bold">1:20</span>
        </Ring>
        <Sparkline values={[10, 12.5, 12.5, 15, 17.5]} label="مثال" />
      </Card>
      <Card className="mt-3">
        <LineChart
          title="مثال"
          unit="كجم"
          points={[
            { label: '1 ديسمبر', value: 15 },
            { label: '8 ديسمبر', value: 17.5 },
            { label: '15 ديسمبر', value: 17.5 },
            { label: '22 ديسمبر', value: 20 },
          ]}
        />
      </Card>

      <SectionTitle>الطبقات</SectionTitle>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => setSheet(true)}>
          ورقة سفلية
        </Button>
        <Button variant="secondary" onClick={() => toast({ message: 'انحفظت الجولة', actionLabel: 'تراجعي', onAction: () => {} })}>
          تنبيه مع تراجع
        </Button>
      </div>
      <BottomSheet open={sheet} onClose={() => setSheet(false)} title="ورقة سفلية">
        <p>الإجراءات الثانوية تكون هنا (قانون هيك).</p>
      </BottomSheet>
      <div className="mt-3 space-y-3">
        <Disclosure title="قسم قابل للطي" icon="list">
          <p>إفصاح تدريجي.</p>
        </Disclosure>
        <EmptyState icon="chart" title="حالة فاضية" body="مع خطوة واضحة جاية." action={<Button>يلا</Button>} />
        <Skeleton className="h-16" />
      </div>

      <SectionTitle>الأيقونات</SectionTitle>
      <ul className="grid grid-cols-5 gap-2">
        {ICONS.map((i) => (
          <li key={i} className="flex flex-col items-center rounded-lg bg-surface p-2 text-caption shadow-soft">
            <Icon name={i} />
            <span className="num">{i}</span>
          </li>
        ))}
      </ul>

      <SectionTitle>صور التمارين (كل التمارين)</SectionTitle>
      <ul className="grid grid-cols-2 gap-2" data-testid="media-sheet">
        {Object.entries(exerciseMap as Record<string, { status: string; confidence: string }>).map(([id, m]) => (
          <li key={id} className="overflow-hidden rounded-lg bg-surface shadow-soft" data-testid={`media-${id}`}>
            <ExerciseMedia id={id} name={illustrationOf(id)} animate className="w-full" title={id} />
            <PhotoCaption id={id} />
            <p className="num p-1 text-center text-caption text-muted">
              {id} · {m.status}
            </p>
          </li>
        ))}
      </ul>

      <SectionTitle>الرسومات</SectionTitle>
      <ul className="grid grid-cols-2 gap-2">
        {ILLUS.map((k) => (
          <li key={k} className="rounded-lg bg-surface p-1 shadow-soft">
            <div className="grid grid-cols-2 gap-1">
              <Illustration name={k} className="w-full" at={0} />
              <Illustration name={k} className="w-full" at={1} muscles />
            </div>
            <p className="num text-center text-caption text-muted">{k}</p>
          </li>
        ))}
      </ul>
    </Screen>
  );
}

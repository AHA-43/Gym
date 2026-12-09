import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DuoIcon } from '../components/DuoIcon';
import { HoldButton } from '../components/HoldButton';
import { BottomSheet } from '../components/BottomSheet';
import { RemindersCard } from '../components/Reminders';
import { useVacation } from '../components/Vacation';
import { Stepper } from '../components/Stepper';
import { Screen } from '../components/TabBar';
import { useToast } from '../components/Toast';
import { Button, Card, IconButton, Num, RowLink, SectionTitle, SegmentedControl, Skeleton, SwitchRow } from '../components/ui';
import { WEEKDAYS_AR } from '../data/days';
import { DISCLAIMER } from '../data/guide';
import { clearAll, downloadJson, exportAll, importAll, validateBackup, type BackupFile } from '../db/backup';
import { ensureSettings, updateSettings } from '../db/repo';
import type { TableName } from '../db/schema';
import { playDone, unlockAudio } from '../hooks/feedback';
import { useSettings, useToday } from '../hooks/useApp';
import { formatDayMonthAr, weekdayOf } from '../logic/dates';

const TABLE_AR: Partial<Record<TableName, string>> = {
  sessions: 'حصص',
  sets: 'جولات',
  measurements: 'قياسات',
  inbody: 'فحوصات InBody',
  habits: 'أيام عادات',
  machineSettings: 'إعدادات أجهزة',
  periods: 'دورات مسجلة',
};

export default function SettingsScreen() {
  const s = useSettings();
  const nav = useNavigate();
  const toast = useToast();
  const today = useToday();
  const fileRef = useRef<HTMLInputElement>(null);
  const vac = useVacation(s ?? ({} as never), today);
  const [preview, setPreview] = useState<{ file: BackupFile; counts: Record<TableName, number> } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  if (!s) return <Skeleton className="m-4 h-64" />;

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setImportError(null);
    try {
      const v = validateBackup(JSON.parse(await f.text()));
      if (v.ok) setPreview({ file: v.file, counts: v.counts });
      else setImportError(v.errorAr);
    } catch {
      setImportError('ما قدرنا نقرأ الملف. تأكدي إنه ملف نسخة احتياطية من خطتي.');
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const doImport = async () => {
    if (!preview) return;
    const snapshot = await exportAll();
    await importAll(preview.file);
    setPreview(null);
    toast({
      message: 'رجّعنا بياناتك من النسخة',
      actionLabel: 'تراجعي',
      durationMs: 8000,
      onAction: () => void importAll(snapshot),
    });
  };

  const doReset = async () => {
    const snapshot = await exportAll();
    await clearAll();
    await ensureSettings(today);
    await updateSettings({ onboarded: true });
    toast({
      message: 'مسحنا كل البيانات',
      actionLabel: 'تراجعي',
      durationMs: 10000,
      onAction: () => void importAll(snapshot),
    });
  };

  return (
    <Screen>
      <div className="mt-2 flex items-center gap-2">
        <IconButton icon="back" label="رجوع" onClick={() => nav(-1)} />
        <h1 className="text-title">الإعدادات</h1>
      </div>

      <SectionTitle duo="bell" tone="sun">التذكير اليومي</SectionTitle>
      <div id="reminders">
        <RemindersCard settings={s} />
      </div>

      <SectionTitle duo="calendar" tone="blue">البرنامج</SectionTitle>
      <Card>
        <label className="mb-3 block font-semibold">
          اسمك (للترحيب)
          <input
            defaultValue={s.name ?? ''}
            onBlur={(e) => void updateSettings({ name: e.target.value.trim() })}
            maxLength={20}
            autoComplete="given-name"
            placeholder="اختياري"
            className="mt-1 block min-h-tap w-full rounded-md border-2 border-line bg-surface px-3"
          />
        </label>
        <label className="block font-semibold">
          تاريخ بداية البرنامج
          <input
            type="date"
            value={s.startDate}
            onChange={(e) => e.target.value && void updateSettings({ startDate: e.target.value })}
            className="mt-1 block min-h-tap w-full rounded-md border-2 border-line bg-surface px-3"
          />
        </label>
        <p className="mt-1 text-caption text-muted">
          {WEEKDAYS_AR[weekdayOf(s.startDate)]} {formatDayMonthAr(s.startDate)} — الأفضل يكون يوم اثنين.
        </p>
        <div className="mt-3">
          <Stepper
            label="خطواتك اليومية بأول أسبوع"
            value={s.stepsBase}
            onChange={(v) => void updateSettings({ stepsBase: Math.round(v) })}
            step={500}
            min={1000}
            max={8000}
            size="md"
          />
          <p className="mt-1 text-caption text-muted">نزيدها 1000 كل أسبوع لين 8000.</p>
        </div>
      </Card>

      <SectionTitle duo="dumbbell">التمرين</SectionTitle>
      <Card className="space-y-3">
        <div>
          <p className="mb-1 font-semibold">الراحة للتمارين الكبيرة</p>
          <p className="mb-1 text-caption text-muted">دفع الأرجل، الهيب ثرست، السحب، ضغط الصدر</p>
          <SegmentedControl
            label="الراحة للتمارين الكبيرة"
            value={String(s.restCompound)}
            onChange={(v) => void updateSettings({ restCompound: Number(v) })}
            options={[
              { value: '90', label: '90 ث' },
              { value: '105', label: '105 ث' },
              { value: '120', label: '120 ث' },
            ]}
          />
        </div>
        <div>
          <p className="mb-1 font-semibold">الراحة لباقي التمارين</p>
          <SegmentedControl
            label="الراحة لباقي التمارين"
            value={String(s.restOther)}
            onChange={(v) => void updateSettings({ restOther: Number(v) })}
            options={[
              { value: '60', label: '60 ث' },
              { value: '75', label: '75 ث' },
              { value: '90', label: '90 ث' },
            ]}
          />
        </div>
        <SwitchRow
          icon={s.sound ? 'sound' : 'mute'}
          label="الأصوات"
          description="صوت نهاية الراحة. لو الجوال على الصامت ممكن ما يطلع."
          checked={s.sound}
          onChange={(v) => {
            void updateSettings({ sound: v });
            if (v) {
              unlockAudio();
              playDone(true);
            }
          }}
        />
        <div>
          <p className="mb-1 flex items-center gap-2 font-semibold">
            <DuoIcon name="moonStars" tone="blue" size={24} className="text-navy" />
            المظهر
          </p>
          <SegmentedControl
            label="المظهر"
            value={s.theme ?? 'auto'}
            onChange={(v) => void updateSettings({ theme: v as 'auto' | 'light' | 'dark' })}
            options={[
              { value: 'auto', label: 'تلقائي' },
              { value: 'light', label: 'فاتح' },
              { value: 'dark', label: 'داكن' },
            ]}
          />
        </div>
        <SwitchRow
          duo="palm"
          tone="sun"
          label="وضع الإجازة"
          description="يوقف البرنامج والتذكيرات، وترجعين لنفس الأسبوع. تقدمك محفوظ."
          checked={!!s.pause}
          onChange={(v) => void (v ? vac.start() : vac.end())}
        />
        <SwitchRow
          duo="flower"
          tone="pink"
          label="متابعة الدورة"
          description="خاصة ومحفوظة في جوالك بس. تخفف التمرين أيامها وما تزيد الوزن فيها."
          checked={!!s.cycleTracking}
          onChange={(v) => void updateSettings({ cycleTracking: v })}
        />
        <SwitchRow
          duo="book"
          label="أسماء الأجهزة بالإنجليزي"
          description="تحت الاسم العربي، تساعدك تعرفين الجهاز"
          checked={s.showEnglish}
          onChange={(v) => void updateSettings({ showEnglish: v })}
        />
        <p className="rounded-lg bg-bg p-3 text-caption text-muted">
          الوحدة: كيلوجرام (كجم)، نفس الملف وأجهزة النادي. الأرقام بالإنجليزي (0–9) مثل الأجهزة.
        </p>
      </Card>

      <SectionTitle duo="lock" tone="blue">بياناتك</SectionTitle>
      <Card className="p-2">
        <RowLink
          icon="download"
          title="نسخة احتياطية"
          subtitle="نزّلي ملف فيه كل بياناتك"
          onClick={() => void exportAll().then((f) => {
            downloadJson(f);
            toast({ message: 'جهزنا الملف' });
          })}
        />
        <RowLink icon="upload" title="استرجاع من نسخة" subtitle="نشوف الملف قبل ما نبدّل شي" onClick={() => fileRef.current?.click()} />
        <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => void onFile(e.target.files?.[0])} />
        {importError && <p role="alert" className="m-2 rounded-lg bg-danger-bg p-3 text-danger">{importError}</p>}
        <div className="p-1">
          <HoldButton title="مسح كل البيانات" body="تقدرين تتراجعين خلال 10 ثواني" icon="trash" holdMs={1400} onConfirm={() => void doReset()} />
        </div>
      </Card>

      <p className="mt-6 text-center text-caption text-muted">{DISCLAIMER}</p>
      <p className="mt-1 text-center text-caption text-muted">كل بياناتك في جوالك بس — بدون حسابات وبدون تتبع.</p>
      <p className="mt-1 text-center text-caption text-muted">
        <button type="button" className="min-h-tap underline" onClick={() => nav('/styleguide')}>
          دليل التصميم
        </button>
      </p>

      <BottomSheet
        open={!!preview}
        onClose={() => setPreview(null)}
        title="استرجاع النسخة"
        footer={
          <div className="flex gap-3">
            <Button variant="secondary" size="lg" className="flex-1" onClick={() => setPreview(null)}>
              إلغاء
            </Button>
            <Button size="lg" className="flex-1" onClick={() => void doImport()}>
              بدّلي بياناتي
            </Button>
          </div>
        }
      >
        {preview && (
          <>
            <p>
              نسخة من <Num>{preview.file.exportedAt.slice(0, 10)}</Num>. فيها:
            </p>
            <ul className="mt-2 grid grid-cols-2 gap-2">
              {(Object.keys(TABLE_AR) as TableName[]).map((t) => (
                <li key={t} className="rounded-lg bg-surface p-2 shadow-soft">
                  <Num className="font-bold">{preview.counts[t] ?? 0}</Num> {TABLE_AR[t]}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-muted">بتنبدل بياناتك الحالية بهالنسخة. تقدرين تتراجعين بعدها بثواني.</p>
          </>
        )}
      </BottomSheet>
    </Screen>
  );
}

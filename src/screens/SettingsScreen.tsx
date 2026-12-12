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
import { Button, Callout, Card, IconButton, Num, RowLink, SectionTitle, SegmentedControl, Skeleton, SwitchRow } from '../components/ui';
import { DISCLAIMER } from '../data/guide';
import { AccountCard } from '../components/AccountCard';
import { downloadCloud, generateRecoveryCode, normalizeCode, removeCloud, uploadCloud } from '../lib/cloudBackup';
import { clearAll, exportAll, importAll, shareOrDownload, validateBackup, type BackupFile } from '../db/backup';
import { decryptBackup, encryptBackup, isEncryptedBackup, type EncryptedBackup } from '../db/backupCrypto';
import { backupAgeDays, formatBytes, getStorageHealth, type StorageHealth } from '../db/storageHealth';
import { ensureSettings, updateSettings } from '../db/repo';
import { useEffect } from 'react';
import type { TableName } from '../db/schema';
import { playDone, unlockAudio } from '../hooks/feedback';
import { useSettings, useToday } from '../hooks/useApp';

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
  const [encFile, setEncFile] = useState<EncryptedBackup | null>(null);
  const [pw, setPw] = useState('');
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [encOut, setEncOut] = useState(false);
  const [health, setHealth] = useState<StorageHealth | null>(null);
  const [cloudOpen, setCloudOpen] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [codeIn, setCodeIn] = useState('');
  const [cloudMsg, setCloudMsg] = useState<string | null>(null);
  const [cloudBusy, setCloudBusy] = useState(false);
  useEffect(() => {
    void getStorageHealth().then(setHealth);
  }, [s?.lastBackupAt]);
  if (!s) return <Skeleton className="m-4 h-64" />;

  const markBackup = () => updateSettings({ lastBackupAt: new Date().toISOString() });
  const doPlainExport = async () => {
    if (await shareOrDownload(await exportAll())) {
      await markBackup();
      toast({ message: 'جهزنا الملف — احفظيه في «ملفات» أو iCloud' });
    }
  };
  const doEncExport = async () => {
    try {
      const f = await exportAll();
      const enc = await encryptBackup(JSON.stringify(f), pw);
      const blob = new Blob([JSON.stringify(enc)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `khotati-backup-${f.exportedAt.slice(0, 10)}.enc.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      await markBackup();
      setEncOut(false);
      setPw('');
      toast({ message: 'جهزنا الملف المشفّر' });
    } catch {
      setPwErr('اكتبي كلمة سر من 6 أحرف أو أكثر.');
    }
  };
  const cloud = s.cloudBackup;
  const enableCloud = async () => {
    setCloudBusy(true);
    setCloudMsg(null);
    const code = generateRecoveryCode();
    const r = await uploadCloud(code);
    setCloudBusy(false);
    if (r === 'ok') await updateSettings({ cloudBackup: { code, lastAt: new Date().toISOString() } });
    else
      setCloudMsg(
        r === 'too-big'
          ? 'حجم بياناتك أكبر من الحد للنسخة السحابية. استخدمي النسخة بالملف.'
          : 'ما قدرنا نرفع الحين. تأكدي من النت وجرّبي بعد شوي.',
      );
  };
  const uploadNow = async () => {
    if (!cloud) return;
    setCloudBusy(true);
    const r = await uploadCloud(cloud.code);
    setCloudBusy(false);
    if (r === 'ok') {
      await updateSettings({ cloudBackup: { ...cloud, lastAt: new Date().toISOString() } });
      setCloudMsg(null);
      toast({ message: 'انرفعت النسخة المشفّرة ✓', icon: 'check' });
    } else setCloudMsg('ما قدرنا نرفع الحين. تأكدي من النت وجرّبي بعد شوي.');
  };
  const disableCloud = async () => {
    if (cloud) await removeCloud(cloud.code);
    await updateSettings({ cloudBackup: undefined });
    setCloudOpen(false);
    toast({ message: 'وقفنا النسخة السحابية وحذفنا النسخة من السيرفر' });
  };
  const doCloudRestore = async () => {
    setCloudBusy(true);
    setCloudMsg(null);
    const r = await downloadCloud(codeIn);
    setCloudBusy(false);
    if (typeof r === 'string') {
      setCloudMsg(
        r === 'not-found'
          ? 'ما لقينا نسخة بهالرمز. تأكدي من الرمز.'
          : r === 'bad-code'
            ? 'الرمز غير صحيح أو الملف تالف.'
            : 'ما قدرنا نتصل. تأكدي من النت.',
      );
      return;
    }
    setRestoreOpen(false);
    setCodeIn('');
    const v = validateBackup(r);
    if (v.ok) setPreview({ file: v.file, counts: v.counts });
  };
  const doDecrypt = async () => {
    if (!encFile) return;
    const txt = await decryptBackup(encFile, pw);
    if (!txt) {
      setPwErr('كلمة السر غلط أو الملف تالف.');
      return;
    }
    const v = validateBackup(JSON.parse(txt));
    setEncFile(null);
    setPw('');
    setPwErr(null);
    if (v.ok) setPreview({ file: v.file, counts: v.counts });
    else setImportError(v.errorAr);
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setImportError(null);
    try {
      const raw: unknown = JSON.parse(await f.text());
      if (isEncryptedBackup(raw)) {
        setEncFile(raw);
        setPw('');
        setPwErr(null);
        if (fileRef.current) fileRef.current.value = '';
        return;
      }
      const v = validateBackup(raw);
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

      <SectionTitle duo="bell" tone="sun">
        التذكير اليومي
      </SectionTitle>
      <div id="reminders">
        <RemindersCard settings={s} />
      </div>

      <SectionTitle duo="calendar" tone="blue">
        البرنامج
      </SectionTitle>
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
          duo="sparkle"
          tone="sun"
          label="الذكاء الاصطناعي النصي والبصري"
          description="مطفي افتراضيًا. لو شغّلتيه: وصف الوجبة أو صورتها، وأرقام أسبوعك (بدون اسمك) تنرسل لخدمة ذكاء اصطناعي لتحليلها. بدونه كل شي يشتغل داخل جوالك."
          checked={!!s.aiEnabled}
          onChange={(v) => void updateSettings({ aiEnabled: v })}
        />
        <SwitchRow
          duo="target"
          label="وضع التركيز في النادي"
          description="يخفي الشروحات والتلميحات أثناء التمرين ويبقي الأرقام وزر التسجيل والألم فقط."
          checked={!!s.gymFocus}
          onChange={(v) => void updateSettings({ gymFocus: v })}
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

      <SectionTitle duo="lock" tone="blue">
        بياناتك
      </SectionTitle>
      <div className="mb-3" data-testid="account-card">
        <AccountCard settings={s} />
      </div>
      {!cloud && !s.account && (s.lastBackupAt === undefined || (backupAgeDays(s.lastBackupAt) ?? 0) >= 7) && (
        <Callout tone="pink" outlined className="mb-3" role="note" data-testid="delete-warning">
          <p className="font-bold text-pink-ink">قبل أي حذف للتطبيق ⚠️</p>
          <p className="mt-1 text-navy">
            حذف التطبيق من الشاشة الرئيسية يمسح كل تمارينك وأوزانك. ما عندك نسخة حديثة، فخذي نسخة الحين، أو فعّلي النسخة السحابية المشفّرة.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button icon="download" onClick={() => void doPlainExport()}>
              خذي نسخة بملف
            </Button>
            <Button
              variant="secondary"
              icon="lock"
              onClick={() => {
                setCloudMsg(null);
                setCloudOpen(true);
              }}
            >
              السحابة المشفّرة
            </Button>
          </div>
        </Callout>
      )}
      <Card className="p-2">
        <RowLink
          icon="download"
          title="نسخة احتياطية"
          subtitle={
            s.lastBackupAt
              ? `آخر نسخة: ${s.lastBackupAt.slice(0, 10)}${(backupAgeDays(s.lastBackupAt) ?? 0) >= 14 ? ' — يستاهل تاخذين نسخة جديدة' : ''}`
              : 'ما أخذتي نسخة للحين — نزّلي ملف فيه كل بياناتك'
          }
          onClick={() => void doPlainExport()}
        />
        <RowLink
          icon="lock"
          title="نسخة مشفّرة بكلمة سر"
          subtitle="لو نسيتي الكلمة ما نقدر نرجّعها"
          onClick={() => {
            setPw('');
            setPwErr(null);
            setEncOut(true);
          }}
        />
        {health && (
          <p className="m-2 rounded-lg bg-bg p-3 text-caption text-muted" data-testid="storage-health">
            {health.persisted === true
              ? 'التخزين محمي من المسح التلقائي.'
              : health.persisted === false
                ? 'المتصفح ممكن يمسح البيانات لو ضاق المكان — خذي نسخة بين فترة وفترة.'
                : 'حالة حماية التخزين غير معروفة في هذا المتصفح.'}
            {health.usageBytes != null &&
              health.quotaBytes != null &&
              ` المستخدم ${formatBytes(health.usageBytes)} من ${formatBytes(health.quotaBytes)}.`}
            {' النسخة تنحفظ في ملفات جوالك ولا ترتفع لأي مكان تلقائيًا.'}
            <strong className="block text-navy">
              انتبهي: حذف التطبيق من الشاشة الرئيسية يمسح كل بياناتك. خذي نسخة قبل أي حذف، وحدّثي بدون حذف.
            </strong>
          </p>
        )}
        <RowLink
          icon="lock"
          title="نسخة سحابية مشفّرة (اختياري)"
          subtitle={
            cloud ? `مفعّلة${cloud.lastAt ? ` — آخر رفع ${cloud.lastAt.slice(0, 10)}` : ''}` : 'نسخة تلقائية مشفّرة تحميك لو انحذف التطبيق'
          }
          onClick={() => {
            setCloudMsg(null);
            setCloudOpen(true);
          }}
        />
        <RowLink
          icon="upload"
          title="استرجاع برمز السحابة"
          subtitle="لو ضاعت بياناتك وعندك الرمز"
          onClick={() => {
            setCloudMsg(null);
            setCodeIn('');
            setRestoreOpen(true);
          }}
        />
        <RowLink icon="upload" title="استرجاع من نسخة" subtitle="نشوف الملف قبل ما نبدّل شي" onClick={() => fileRef.current?.click()} />
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
        {importError && (
          <p role="alert" className="m-2 rounded-lg bg-danger-bg p-3 text-danger">
            {importError}
          </p>
        )}
        <div className="p-1">
          <HoldButton
            title="مسح كل البيانات"
            body="تقدرين تتراجعين خلال 10 ثواني"
            icon="trash"
            holdMs={1400}
            onConfirm={() => void doReset()}
          />
        </div>
      </Card>

      <p className="mt-6 text-center text-caption text-muted">{DISCLAIMER}</p>
      <p className="mt-1 text-center text-caption text-muted">بياناتك في جوالك، وتنحفظ في حسابك لو سوّيتيه. بدون تتبع.</p>
      <p className="mt-1 text-center text-caption text-muted">
        <button type="button" className="min-h-tap underline" onClick={() => nav('/styleguide')}>
          دليل التصميم
        </button>
      </p>

      <BottomSheet
        open={cloudOpen}
        onClose={() => setCloudOpen(false)}
        title="نسخة سحابية مشفّرة"
        footer={
          cloud ? (
            <div className="flex w-full flex-col gap-2">
              <Button size="lg" className="w-full" disabled={cloudBusy} onClick={() => void uploadNow()}>
                ارفعي الحين
              </Button>
              <Button variant="ghost" className="w-full" onClick={() => void disableCloud()}>
                أوقفي واحذفي نسختي من السيرفر
              </Button>
            </div>
          ) : (
            <Button size="lg" className="w-full" disabled={cloudBusy} onClick={() => void enableCloud()}>
              {cloudBusy ? 'ثواني…' : 'فعّلي النسخة السحابية'}
            </Button>
          )
        }
      >
        <div className="space-y-2 text-muted" data-testid="cloud-sheet">
          <p>بياناتك (التمارين والأوزان والتغذية والإعدادات، بدون الصور) تنشفّر داخل جوالك قبل ما تطلع، وتنرفع تلقائيًا مرة باليوم.</p>
          <p>السيرفر يشوف ملف مشفّر بس، وما يقدر يقرأه. بدون «رمز الاسترجاع» ما أحد يقدر يفتحه، حتى نحن.</p>
          <p>لو انحذف التطبيق أو بدّلتي الجوال، تدخلين الرمز وترجع بياناتك.</p>
          {cloud && (
            <div className="rounded-xl bg-pink-100 p-3 text-navy">
              <p className="font-semibold">رمز الاسترجاع (احفظيه في مكان آمن، مثل «ملاحظات»):</p>
              <p dir="ltr" className="mt-1 select-all text-center text-title font-bold tracking-wider" data-testid="recovery-code">
                {cloud.code}
              </p>
              <p className="mt-1 text-caption">لو ضاع الرمز وانحذف التطبيق، ما نقدر نرجّع النسخة.</p>
            </div>
          )}
          {cloudMsg && (
            <p role="alert" className="rounded-lg bg-danger-bg p-3 text-danger">
              {cloudMsg}
            </p>
          )}
        </div>
      </BottomSheet>
      <BottomSheet
        open={restoreOpen}
        onClose={() => setRestoreOpen(false)}
        title="استرجاع برمز السحابة"
        footer={
          <Button
            size="lg"
            className="w-full"
            disabled={cloudBusy || normalizeCode(codeIn).length < 16}
            onClick={() => void doCloudRestore()}
          >
            {cloudBusy ? 'ثواني…' : 'ابحثي عن نسختي'}
          </Button>
        }
      >
        <p className="mb-2 text-caption text-muted">اكتبي الرمز اللي حفظتيه (16 حرف). نشوف النسخة قبل ما نبدّل شي.</p>
        <input
          dir="ltr"
          autoComplete="off"
          autoCapitalize="characters"
          aria-label="رمز الاسترجاع"
          value={codeIn}
          onChange={(e) => setCodeIn(e.target.value)}
          placeholder="XXXX-XXXX-XXXX-XXXX"
          className="min-h-tap w-full rounded-lg border-2 border-line bg-surface px-3 text-center tracking-wider"
        />
        {cloudMsg && (
          <p role="alert" className="mt-2 rounded-lg bg-danger-bg p-3 text-danger">
            {cloudMsg}
          </p>
        )}
      </BottomSheet>
      <BottomSheet
        open={encOut || !!encFile}
        onClose={() => {
          setEncOut(false);
          setEncFile(null);
          setPw('');
        }}
        title={encOut ? 'نسخة مشفّرة' : 'الملف مشفّر'}
        footer={
          <Button size="lg" className="w-full" onClick={() => void (encOut ? doEncExport() : doDecrypt())}>
            {encOut ? 'نزّلي الملف المشفّر' : 'فكّي التشفير'}
          </Button>
        }
      >
        <p className="mb-2 text-caption text-muted">
          {encOut ? 'اختاري كلمة سر. ما نحفظها في أي مكان — لو ضاعت ما يمدينا نرجّع النسخة.' : 'اكتبي كلمة السر اللي حطيتيها وقت النسخ.'}
        </p>
        <input
          type="password"
          dir="ltr"
          autoComplete="off"
          aria-label="كلمة السر"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          className="min-h-tap w-full rounded-lg border border-line bg-surface px-3"
        />
        {pwErr && (
          <p role="alert" className="mt-2 text-danger">
            {pwErr}
          </p>
        )}
      </BottomSheet>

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

import { useEffect, useMemo, useState } from 'react';
import { saveMachineSetting } from '../../db/repo';
import { compressImage } from '../../lib/image';
import { youtubeId } from '../../lib/youtube';
import type { MachineSetting } from '../../db/schema';
import { BottomSheet } from '../BottomSheet';
import { useToast } from '../Toast';
import { Button, SegmentedControl } from '../ui';
import { SetupGuideView } from '../HowTo';
import { alternativesOf, findExercise } from '../../data/exercises';

/** «إعدادات الجهاز»: seat height, pad position, note, optional photo — shown every time after. */
export function MachineSettingsSheet({
  open,
  onClose,
  exerciseId,
  exerciseName,
  current,
}: {
  open: boolean;
  onClose: () => void;
  exerciseId: string;
  exerciseName: string;
  current: MachineSetting | undefined;
}) {
  const toast = useToast();
  const ex = findExercise(exerciseId);
  const [seat, setSeat] = useState('');
  const [pad, setPad] = useState('');
  const [note, setNote] = useState('');
  const [jump, setJump] = useState<'auto' | '2.5' | '5'>('auto');
  const [photo, setPhoto] = useState<Blob | undefined>();
  const [video, setVideo] = useState('');
  const [prefAlt, setPrefAlt] = useState('');

  useEffect(() => {
    if (!open) return;
    setSeat(current?.seat ?? '');
    setPad(current?.pad ?? '');
    setNote(current?.note ?? '');
    setJump(current?.minJumpKg === 5 ? '5' : current?.minJumpKg === 2.5 ? '2.5' : 'auto');
    setPhoto(current?.photo);
    setVideo(current?.videoUrl ?? '');
    setPrefAlt(current?.preferredAltId ?? '');
  }, [open, current]);

  const photoUrl = useMemo(() => (photo ? URL.createObjectURL(photo) : undefined), [photo]);
  useEffect(
    () => () => {
      if (photoUrl) URL.revokeObjectURL(photoUrl);
    },
    [photoUrl],
  );

  const save = async () => {
    await saveMachineSetting({
      exerciseId,
      seat: seat.trim() || undefined,
      pad: pad.trim() || undefined,
      note: note.trim() || undefined,
      minJumpKg: jump === 'auto' ? undefined : Number(jump),
      preferredAltId: prefAlt || undefined,
      photo,
      videoUrl: youtubeId(video) ? video.trim() : undefined,
    });
    toast({ message: 'حفظنا إعدادات الجهاز' });
    onClose();
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setPhoto(await compressImage(f));
  };

  const field = 'mt-1 block min-h-tap w-full rounded-md border-2 border-line bg-surface px-3 focus:border-blue-ink';
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="إعدادات الجهاز"
      footer={
        <Button block size="lg" icon="check" onClick={() => void save()}>
          احفظي
        </Button>
      }
    >
      <p className="mb-3 text-muted">
        {exerciseName} — اضبطي الجهاز على جسمك، وبعدها اكتبي الأرقام اللي على الجهاز عشان ما تحتاجين تتذكرينها.
      </p>
      {ex && (
        <details className="mb-3 rounded-xl bg-blue-100 p-3" open={!current}>
          <summary className="min-h-tap cursor-pointer font-semibold text-blue-ink">كيف أضبطه على جسمي؟</summary>
          <div className="mt-2">
            <SetupGuideView ex={ex} compact />
          </div>
        </details>
      )}
      <div className="grid grid-cols-2 gap-3">
        <label className="block font-semibold">
          ارتفاع المقعد
          <input className={field} value={seat} onChange={(e) => setSeat(e.target.value)} inputMode="text" placeholder="مثلًا 4" />
        </label>
        <label className="block font-semibold">
          مكان الوسادة
          <input className={field} value={pad} onChange={(e) => setPad(e.target.value)} placeholder="مثلًا 2" />
        </label>
      </div>
      <label className="mt-3 block font-semibold">
        ملاحظة
        <textarea
          className={`${field} min-h-[88px] py-2`}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="مثلًا: المقبض الثاني، الظهر لاصق"
        />
      </label>
      <div className="mt-3">
        <p className="mb-1 font-semibold">أقل زيادة بالجهاز</p>
        <SegmentedControl
          label="أقل زيادة بالجهاز"
          value={jump}
          onChange={setJump}
          options={[
            { value: 'auto', label: 'ما أدري' },
            { value: '2.5', label: '2.5 كجم' },
            { value: '5', label: '5 كجم' },
          ]}
        />
      </div>
      {ex && alternativesOf(ex).length > 0 && (
        <label className="mt-3 block font-semibold">
          بديلي المفضل لو الجهاز مشغول
          <select className={field} value={prefAlt} onChange={(e) => setPrefAlt(e.target.value)}>
            <option value="">أول بديل في القائمة</option>
            {alternativesOf(ex).map((a) => (
              <option key={a.id} value={a.id}>
                {a.nameAr}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="mt-3 block font-semibold">
        فيديوي المفضل (رابط يوتيوب، اختياري)
        <input
          className={field}
          value={video}
          onChange={(e) => setVideo(e.target.value)}
          inputMode="url"
          dir="ltr"
          placeholder="https://youtu.be/..."
        />
        <span className="mt-1 block text-caption font-normal text-muted">
          {video && !youtubeId(video) ? 'الرابط مو من يوتيوب' : 'لقيتي فيديو عجبك؟ حطيه هنا ويشتغل داخل التطبيق كل مرة.'}
        </span>
      </label>
      <div className="mt-3">
        <p className="mb-1 font-semibold">صورة الإعداد (اختياري)</p>
        {photoUrl && <img src={photoUrl} alt="صورة إعداد الجهاز" className="mb-2 max-h-48 w-full rounded-lg object-cover" />}
        <div className="flex flex-wrap gap-2">
          <label className="pressable inline-flex min-h-tap cursor-pointer items-center gap-2 rounded-lg border-2 border-line bg-surface px-4 font-semibold">
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={(e) => void onFile(e.target.files?.[0])}
            />
            {photo ? 'غيّري الصورة' : 'صوّري الإعداد'}
          </label>
          {photo && (
            <Button variant="ghost" onClick={() => setPhoto(undefined)}>
              احذفي الصورة
            </Button>
          )}
        </div>
        <p className="mt-1 text-caption text-muted">الصورة تنحفظ في جوالك بس.</p>
      </div>
    </BottomSheet>
  );
}

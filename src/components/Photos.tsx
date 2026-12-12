import { DuoIcon } from './DuoIcon';
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { db, uid, type ProgressPhoto } from '../db/schema';
import { compressImage } from '../lib/image';
import { buildCompareImage, saveImageToPhone } from '../lib/share';
import { daysBetween, formatDayMonthAr } from '../logic/dates';
import { Icon } from './Icon';
import { useToast } from './Toast';
import { BeforeAfter } from './BeforeAfter';
import { Button, Card, Num, SegmentedControl } from './ui';

function usePhotoUrl(p: ProgressPhoto | undefined): string | undefined {
  const url = useMemo(() => (p ? URL.createObjectURL(p.blob) : undefined), [p]);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  return url;
}

function Thumb({ p, onDelete, onSave, label }: { p: ProgressPhoto; onDelete?: () => void; onSave?: () => void; label?: string }) {
  const url = usePhotoUrl(p);
  const [loaded, setLoaded] = useState(false);
  return (
    <figure className="relative m-0">
      {url && (
        <img
          src={url}
          alt={`صورة ${formatDayMonthAr(p.date)}`}
          onLoad={() => setLoaded(true)}
          className={`blur-up aspect-[3/4] w-full rounded-xl object-cover shadow-soft${loaded ? ' is-loaded' : ''}`}
        />
      )}
      <figcaption className="mt-1 text-center text-caption font-semibold">{label ?? formatDayMonthAr(p.date)}</figcaption>
      {onSave && (
        <button
          type="button"
          onClick={onSave}
          aria-label={`احفظي صورة ${formatDayMonthAr(p.date)} في جوالك`}
          className="pressable absolute start-1 top-1 inline-flex h-11 w-11 items-center justify-center rounded-full bg-surface/90 text-blue-ink shadow-soft"
        >
          <Icon name="download" size={18} />
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          aria-label={`احذفي صورة ${formatDayMonthAr(p.date)}`}
          className="pressable absolute end-1 top-1 inline-flex h-11 w-11 items-center justify-center rounded-full bg-surface/90 text-muted shadow-soft"
        >
          <Icon name="trash" size={18} />
        </button>
      )}
    </figure>
  );
}

function CompareView({ first, last }: { first: ProgressPhoto; last: ProgressPhoto }) {
  const [mode, setMode] = useState<'side' | 'slider'>('slider');
  const a = usePhotoUrl(first);
  const b = usePhotoUrl(last);
  return (
    <div>
      <div className="mb-2">
        <SegmentedControl
          label="طريقة المقارنة"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'slider', label: 'سلايدر' },
            { value: 'side', label: 'جنب بعض' },
          ]}
        />
      </div>
      {mode === 'slider' && a && b ? (
        <BeforeAfter
          before={a}
          after={b}
          beforeLabel={`البداية · ${formatDayMonthAr(first.date)}`}
          afterLabel={`الحين · ${formatDayMonthAr(last.date)}`}
        />
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Thumb p={first} label={`البداية · ${formatDayMonthAr(first.date)}`} />
          <Thumb p={last} label={`الحين · ${formatDayMonthAr(last.date)}`} />
        </div>
      )}
    </div>
  );
}

/** «صوري» — private before/after photos with a side-by-side compare. */
export function ProgressPhotos({ today }: { today: string }) {
  const toast = useToast();
  const photos = useLiveQuery(() => db.photos.orderBy('date').toArray(), []);
  const [compare, setCompare] = useState(false);
  if (!photos) return null;
  const first = photos[0];
  const last = photos.at(-1);
  const lastAge = last ? daysBetween(last.date, today) : null;

  const add = async (f: File | undefined) => {
    if (!f) return;
    const blob = await compressImage(f, 1200, 0.8);
    const p: ProgressPhoto = { id: uid(), date: today, blob };
    await db.photos.put(p);
    toast({
      message: 'حفظناها في التطبيق 📸 تبين نسخة في ألبوم الصور؟',
      actionLabel: 'احفظيها',
      durationMs: 7000,
      onAction: () => void save(p),
    });
  };
  const save = async (p: ProgressPhoto) => {
    const r = await saveImageToPhone(p.blob, `khotati-${p.date}.jpg`);
    if (r !== 'cancelled') toast({ message: r === 'shared' ? 'اختاري «حفظ الصورة» 📲' : 'نزلت الصورة على جوالك 📲' });
  };
  const saveCompare = async () => {
    if (!first || !last) return;
    const weeks = Math.max(1, Math.round(daysBetween(first.date, last.date) / 7));
    const blob = await buildCompareImage({
      before: first.blob,
      after: last.blob,
      beforeLabel: `البداية · ${formatDayMonthAr(first.date)}`,
      afterLabel: `بعد ${weeks} أسبوع · ${formatDayMonthAr(last.date)}`,
      weeks,
      name: (await db.settings.get('app'))?.name?.trim() || 'اسما',
    });
    const r = await saveImageToPhone(blob, `khotati-before-after-${last.date}.jpg`, 'قبل وبعد 💗');
    if (r !== 'cancelled') toast({ message: r === 'shared' ? 'اختاري «حفظ الصورة» 📲' : 'نزلت صورة المقارنة 📲' });
  };
  const remove = (p: ProgressPhoto) => {
    void db.photos.delete(p.id);
    toast({ message: 'حذفنا الصورة', actionLabel: 'تراجعي', onAction: () => void db.photos.put(p) });
  };

  return (
    <Card>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-heading">
            <DuoIcon name="camera" size={28} className="text-navy" />
            صوري
          </h2>
          <p className="text-caption text-muted">كل 4 أسابيع، نفس المكان والإضاءة واللبس. محفوظة في جوالك بس — ما ترتفع لأي موقع</p>
        </div>
        {lastAge !== null && lastAge >= 28 && (
          <span className="rounded-full bg-pink-100 px-2.5 py-0.5 text-caption font-semibold text-pink-ink">وقت صورة جديدة!</span>
        )}
      </div>

      {compare && first && last && first.id !== last.id ? (
        <div className="mt-3">
          <CompareView first={first} last={last} />
          <p className="mt-2 text-center font-semibold text-pink-ink">
            <Num>{Math.max(1, Math.round(daysBetween(first.date, last.date) / 7))}</Num> أسبوع من الشغل 💗
          </p>
          <Button block icon="download" className="mt-2" onClick={() => void saveCompare()}>
            احفظي صورة المقارنة في جوالك 💗
          </Button>
          <Button variant="ghost" block onClick={() => setCompare(false)}>
            رجوع لكل الصور
          </Button>
        </div>
      ) : photos.length > 0 ? (
        <ul className="mt-3 grid grid-cols-3 gap-2">
          {[...photos].reverse().map((p) => (
            <li key={p.id}>
              <Thumb p={p} onDelete={() => remove(p)} onSave={() => void save(p)} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 rounded-lg bg-bg p-3 text-muted">ما فيه صور للحين. صورة البداية بتفرحك كثير بعد 12 أسبوع 🌸</p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <label className="btn-rose pressable inline-flex min-h-tap cursor-pointer items-center gap-2 rounded-lg px-5 font-semibold text-white">
          <input type="file" accept="image/*" capture="user" className="sr-only" onChange={(e) => void add(e.target.files?.[0])} />
          <Icon name="camera" size={20} /> صورة جديدة
        </label>
        {photos.length >= 2 && !compare && (
          <Button variant="secondary" icon="swap" onClick={() => setCompare(true)}>
            قارني قبل وبعد
          </Button>
        )}
      </div>
    </Card>
  );
}

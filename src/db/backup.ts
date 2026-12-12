import { TABLES, db, type MachineSetting, type TableName } from './schema';

export const BACKUP_APP = 'khotati';
export const BACKUP_VERSION = 1;

type SerializedMachine = Omit<MachineSetting, 'photo'> & { photo?: string };

export interface BackupFile {
  app: typeof BACKUP_APP;
  version: number;
  exportedAt: string;
  data: Record<TableName, unknown[]>;
}

async function blobToDataUrl(b: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(b);
  });
}

async function dataUrlToBlob(u: string): Promise<Blob> {
  const res = await fetch(u);
  return res.blob();
}

export async function exportAll(): Promise<BackupFile> {
  const data = {} as Record<TableName, unknown[]>;
  for (const t of TABLES) {
    const rows = await db.table(t).toArray();
    if (t === 'photos') {
      data[t] = await Promise.all(
        (rows as { id: string; date: string; blob: Blob }[]).map(async (ph) => ({
          id: ph.id,
          date: ph.date,
          blob: await blobToDataUrl(ph.blob),
        })),
      );
    } else if (t === 'machineSettings') {
      data[t] = await Promise.all(
        (rows as MachineSetting[]).map(async (m): Promise<SerializedMachine> => {
          const { photo, ...rest } = m;
          return photo ? { ...rest, photo: await blobToDataUrl(photo) } : rest;
        }),
      );
    } else data[t] = rows;
  }
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data };
}

export type ValidationResult = { ok: true; file: BackupFile; counts: Record<TableName, number> } | { ok: false; errorAr: string };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Validates an imported backup and returns a preview (row counts). */
export function validateBackup(raw: unknown): ValidationResult {
  if (!isObj(raw) || raw.app !== BACKUP_APP) return { ok: false, errorAr: 'هذا الملف مو نسخة من خطتي.' };
  if (typeof raw.version !== 'number' || raw.version > BACKUP_VERSION)
    return { ok: false, errorAr: 'نسخة الملف أحدث من التطبيق. حدّثي التطبيق وجربي مرة ثانية.' };
  if (!isObj(raw.data)) return { ok: false, errorAr: 'الملف ناقص أو خربان.' };
  const counts = {} as Record<TableName, number>;
  for (const t of TABLES) {
    const rows = raw.data[t] ?? [];
    if (!Array.isArray(rows) || !rows.every(isObj)) return { ok: false, errorAr: 'الملف ناقص أو خربان.' };
    counts[t] = rows.length;
  }
  const settings = raw.data.settings as Record<string, unknown>[] | undefined;
  if (settings?.length && typeof settings[0]?.startDate !== 'string') return { ok: false, errorAr: 'الملف ناقص أو خربان.' };
  for (const s of (raw.data.sets ?? []) as Record<string, unknown>[]) {
    if (typeof s.id !== 'string' || typeof s.weight !== 'number' || typeof s.reps !== 'number')
      return { ok: false, errorAr: 'فيه جولات غير صحيحة بالملف.' };
  }
  return { ok: true, file: raw as unknown as BackupFile, counts };
}

/** Replaces all data with the backup (single transaction). */
export async function importAll(file: BackupFile): Promise<void> {
  const machine = await Promise.all(
    ((file.data.machineSettings ?? []) as SerializedMachine[]).map(async (m) => {
      const { photo, ...rest } = m;
      return photo ? { ...rest, photo: await dataUrlToBlob(photo) } : rest;
    }),
  );
  const photos = await Promise.all(
    ((file.data.photos ?? []) as { id: string; date: string; blob: string }[]).map(async (ph) => ({
      ...ph,
      blob: await dataUrlToBlob(ph.blob),
    })),
  );
  await db.transaction(
    'rw',
    TABLES.map((t) => db.table(t)),
    async () => {
      for (const t of TABLES) {
        await db.table(t).clear();
        const rows = t === 'machineSettings' ? machine : t === 'photos' ? photos : (file.data[t] ?? []);
        if (rows.length) await db.table(t).bulkPut(rows);
      }
    },
  );
}

export async function clearAll(): Promise<void> {
  await db.transaction(
    'rw',
    TABLES.map((t) => db.table(t)),
    async () => {
      for (const t of TABLES) await db.table(t).clear();
    },
  );
}

/**
 * Save a backup file. On iPhone the share sheet lets her put it in Files/iCloud Drive or send it to
 * herself (one tap, nothing leaves the phone unless she chooses). Falls back to a plain download.
 * Returns false only if she cancelled the share sheet.
 */
export async function shareOrDownload(file: BackupFile): Promise<boolean> {
  const name = `khotati-backup-${file.exportedAt.slice(0, 10)}.json`;
  try {
    const f = new File([JSON.stringify(file)], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [f] })) {
      await navigator.share({ files: [f], title: 'نسخة خطتي الاحتياطية' });
      return true;
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return false;
  }
  downloadJson(file);
  return true;
}

export function downloadJson(file: BackupFile): void {
  const blob = new Blob([JSON.stringify(file)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `khotati-backup-${file.exportedAt.slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

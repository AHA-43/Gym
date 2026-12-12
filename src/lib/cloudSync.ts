import { TABLES, db, type CloudAccount } from '../db/schema';
import { exportAll, importAll, validateBackup, type BackupFile } from '../db/backup';
import { updateSettings } from '../db/repo';

/**
 * Optional account + database sync (Supabase: GoTrue + PostgREST over plain fetch).
 * The app stays local-first: Dexie is the working copy; the cloud holds a snapshot per user
 * (row-level security: each user can only touch their own row). Photos stay on the phone.
 * The publishable key is public by design; security comes from RLS + the user's JWT.
 */
export const SUPABASE_URL = 'https://lafjgemmtohbuwcmemnr.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_eCPzY1q4sCCZ3yQMQorYuw_XLC5MV6S';

export type AuthError = 'bad-credentials' | 'exists' | 'weak' | 'rate' | 'offline' | 'error';

export const AUTH_ERROR_AR: Record<AuthError, string> = {
  'bad-credentials': 'الإيميل أو كلمة السر غير صحيحة.',
  exists: 'هذا الإيميل مسجّل من قبل. جرّبي «دخول».',
  weak: 'كلمة السر ضعيفة. استخدمي 8 أحرف أو أكثر.',
  rate: 'محاولات كثيرة. جرّبي بعد شوي.',
  offline: 'ما قدرنا نتصل. تأكدي من النت.',
  error: 'صار خطأ غير متوقع. جرّبي بعد شوي.',
};

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user: { id: string; email?: string };
}

const headers = (token?: string): Record<string, string> => ({
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${token ?? SUPABASE_KEY}`,
  'Content-Type': 'application/json',
});

function toAccount(t: TokenResponse, email: string, prev?: CloudAccount): CloudAccount {
  return {
    ...(prev ?? {}),
    userId: t.user.id,
    email: t.user.email ?? email,
    accessToken: t.access_token,
    refreshToken: t.refresh_token,
    expiresAt: Math.floor(Date.now() / 1000) + t.expires_in,
  };
}

async function authErr(res: Response): Promise<AuthError> {
  const j = (await res.json().catch(() => ({}))) as { error_code?: string; msg?: string; error?: string };
  const c = `${j.error_code ?? ''} ${j.msg ?? ''} ${j.error ?? ''}`.toLowerCase();
  if (res.status === 429 || c.includes('rate')) return 'rate';
  if (c.includes('invalid_credentials') || c.includes('invalid login')) return 'bad-credentials';
  if (c.includes('already') || c.includes('exists')) return 'exists';
  if (c.includes('weak') || c.includes('password')) return 'weak';
  return 'error';
}

export async function signIn(email: string, password: string): Promise<CloudAccount | AuthError> {
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) return authErr(res);
    return toAccount((await res.json()) as TokenResponse, email);
  } catch {
    return 'offline';
  }
}

/** Creates the account (usable immediately) and signs in. */
export async function signUp(email: string, password: string): Promise<CloudAccount | AuthError> {
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) return authErr(res);
    return signIn(email, password);
  } catch {
    return 'offline';
  }
}

/** A valid account (token refreshed when it is about to expire), or null if the session is gone. */
export async function freshAccount(acc: CloudAccount, now = Date.now()): Promise<CloudAccount | null | 'offline'> {
  if (acc.expiresAt - 60 > now / 1000) return acc;
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ refresh_token: acc.refreshToken }),
    });
    if (res.status === 400 || res.status === 401) return null;
    if (!res.ok) return 'offline';
    const next = toAccount((await res.json()) as TokenResponse, acc.email, acc);
    await updateSettings({ account: next });
    return next;
  } catch {
    return 'offline';
  }
}

// ───────────── snapshot ─────────────

export interface CloudCopy {
  file: BackupFile;
  updatedAt: string;
}

/** Local data without photos and without any account secrets. */
export async function exportForAccount(): Promise<BackupFile> {
  const f = await exportAll();
  const data = { ...f.data, photos: [] } as BackupFile['data'];
  data.machineSettings = (data.machineSettings as { photo?: string }[]).map(({ photo: _p, ...rest }) => rest);
  data.settings = (data.settings as Record<string, unknown>[]).map((r) => ({ ...r, account: undefined, cloudBackup: undefined }));
  return { ...f, data };
}

export async function pullSnapshot(acc: CloudAccount): Promise<CloudCopy | null | 'error'> {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/snapshots?select=payload,updated_at&user_id=eq.${acc.userId}`, {
      headers: headers(acc.accessToken),
    });
    if (!res.ok) return 'error';
    const rows = (await res.json()) as { payload: unknown; updated_at: string }[];
    const row = rows[0];
    if (!row) return null;
    const v = validateBackup(row.payload);
    return v.ok ? { file: v.file, updatedAt: row.updated_at } : 'error';
  } catch {
    return 'error';
  }
}

/** Pushes the snapshot; returns the new `updated_at` we stored, or null on failure. */
export async function pushSnapshot(acc: CloudAccount, file: BackupFile): Promise<string | null> {
  const updatedAt = new Date().toISOString();
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/snapshots?on_conflict=user_id`, {
      method: 'POST',
      headers: { ...headers(acc.accessToken), Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ user_id: acc.userId, payload: file, device: navigator.userAgent.slice(0, 80), updated_at: updatedAt }),
    });
    return res.ok ? updatedAt : null;
  } catch {
    return null;
  }
}

/** Cheap change detector for local data (row counts, newest set, settings size). */
export async function fingerprint(): Promise<string> {
  const counts = await Promise.all(TABLES.filter((t) => t !== 'photos').map((t) => db.table(t).count()));
  const lastSet = (await db.sets.orderBy('date').last())?.date ?? '';
  const st = (await db.settings.get('app')) ?? {};
  const { account: _a, ...rest } = st as Record<string, unknown>;
  return `${counts.join('.')}|${lastSet}|${JSON.stringify(rest).length}`;
}

export async function localIsEmpty(): Promise<boolean> {
  return (await db.sessions.count()) === 0 && (await db.sets.count()) === 0 && (await db.homeSessions.count()) === 0;
}

export type SyncDecision = 'noop' | 'push' | 'pull' | 'conflict';

/**
 * The rule that makes losing data impossible: an empty device never overwrites the cloud,
 * and two diverged copies are never merged silently (she chooses).
 */
export function decideSync(i: { localEmpty: boolean; cloudAt: string | null; lastCloudAt?: string; localChanged: boolean }): SyncDecision {
  if (i.cloudAt === null) return i.localEmpty ? 'noop' : 'push';
  if (i.localEmpty) return 'pull';
  const cloudChanged = i.cloudAt !== i.lastCloudAt;
  if (!cloudChanged) return i.localChanged ? 'push' : 'noop';
  return i.localChanged ? 'conflict' : 'pull';
}

/** Replace local data with the cloud copy, keeping local photos and her signed-in account. */
export async function restoreCopy(acc: CloudAccount, copy: CloudCopy): Promise<void> {
  const photos = await db.photos.toArray();
  const machinePhotos = (await db.machineSettings.toArray()).filter((m) => m.photo);
  await importAll(copy.file);
  if (photos.length) await db.photos.bulkPut(photos);
  for (const m of machinePhotos) await db.machineSettings.update(m.exerciseId, { photo: m.photo });
  const fp = await fingerprint();
  await updateSettings({ account: { ...acc, lastCloudAt: copy.updatedAt, lastFingerprint: fp, lastSyncAt: new Date().toISOString() } });
}

export type SyncOutcome =
  { kind: 'noop' | 'pushed' | 'pulled' | 'error' | 'signed-out' | 'offline' } | { kind: 'conflict'; copy: CloudCopy };

/** One sync pass. Safe to call often. */
export async function syncOnce(account: CloudAccount): Promise<SyncOutcome> {
  try {
    return await syncUnsafe(account);
  } catch (e) {
    console.error('sync failed', e);
    return { kind: 'error' };
  }
}

async function syncUnsafe(account: CloudAccount): Promise<SyncOutcome> {
  const acc = await freshAccount(account);
  if (acc === 'offline') return { kind: 'offline' };
  if (acc === null) return { kind: 'signed-out' };
  const cloud = await pullSnapshot(acc);
  if (cloud === 'error') return { kind: 'error' };
  const fp = await fingerprint();
  const d = decideSync({
    localEmpty: await localIsEmpty(),
    cloudAt: cloud?.updatedAt ?? null,
    lastCloudAt: acc.lastCloudAt,
    localChanged: fp !== acc.lastFingerprint,
  });
  if (d === 'noop') return { kind: 'noop' };
  if (d === 'conflict' && cloud) return { kind: 'conflict', copy: cloud };
  if (d === 'pull' && cloud) {
    await restoreCopy(acc, cloud);
    return { kind: 'pulled' };
  }
  const at = await pushSnapshot(acc, await exportForAccount());
  if (!at) return { kind: 'error' };
  await updateSettings({ account: { ...acc, lastCloudAt: at, lastFingerprint: fp, lastSyncAt: new Date().toISOString() } });
  return { kind: 'pushed' };
}

/** She chose «keep this phone»: overwrite the cloud copy (old one stays in server history). */
export async function forcePush(account: CloudAccount): Promise<boolean> {
  const acc = await freshAccount(account);
  if (!acc || acc === 'offline') return false;
  const fp = await fingerprint();
  const at = await pushSnapshot(acc, await exportForAccount());
  if (!at) return false;
  await updateSettings({ account: { ...acc, lastCloudAt: at, lastFingerprint: fp, lastSyncAt: new Date().toISOString() } });
  return true;
}

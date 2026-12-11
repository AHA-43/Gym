import { exportAll, validateBackup, type BackupFile } from '../db/backup';
import { decryptBackup, encryptBackup, isEncryptedBackup } from '../db/backupCrypto';

/**
 * Opt-in encrypted cloud backup (off by default). Everything is encrypted on the phone with a
 * random recovery code; the server stores only ciphertext under a hash of that code.
 * Photos are left out (size): the rest of the data (sessions, sets, nutrition, settings) is included.
 */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I confusion
export const MAX_PLAIN_BYTES = 2_500_000;

/** 16 random characters, shown as XXXX-XXXX-XXXX-XXXX (80 bits). */
export function generateRecoveryCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const raw = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
  return raw.match(/.{4}/g)!.join('-');
}

export const normalizeCode = (c: string): string => c.toUpperCase().replace(/[^A-Z0-9]/g, '');

export async function cloudId(code: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`khotati-cloud:${normalizeCode(code)}`));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function exportForCloud(): Promise<BackupFile> {
  const f = await exportAll();
  const data = { ...f.data, photos: [] } as BackupFile['data'];
  data.machineSettings = (data.machineSettings as { photo?: string }[]).map(({ photo: _p, ...rest }) => rest);
  return { ...f, data };
}

export type CloudResult = 'ok' | 'too-big' | 'offline' | 'error';

export async function uploadCloud(code: string): Promise<CloudResult> {
  try {
    const json = JSON.stringify(await exportForCloud());
    if (json.length > MAX_PLAIN_BYTES) return 'too-big';
    const payload = JSON.stringify(await encryptBackup(json, normalizeCode(code)));
    const res = await fetch('/api/backup/put', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: await cloudId(code), payload }),
    });
    return res.ok ? 'ok' : 'error';
  } catch {
    return 'offline';
  }
}

export async function downloadCloud(code: string): Promise<BackupFile | 'not-found' | 'bad-code' | 'offline'> {
  try {
    const res = await fetch('/api/backup/get', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: await cloudId(code) }),
    });
    if (res.status === 404) return 'not-found';
    if (!res.ok) return 'offline';
    const { payload } = (await res.json()) as { payload: string };
    const enc: unknown = JSON.parse(payload);
    if (!isEncryptedBackup(enc)) return 'bad-code';
    const plain = await decryptBackup(enc, normalizeCode(code));
    if (!plain) return 'bad-code';
    const v = validateBackup(JSON.parse(plain));
    return v.ok ? v.file : 'bad-code';
  } catch {
    return 'offline';
  }
}

export async function removeCloud(code: string): Promise<void> {
  await fetch('/api/backup/remove', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: await cloudId(code) }),
  }).catch(() => {});
}

/** Due when enabled and the last upload is older than a day. */
export function cloudDue(lastAt: string | undefined, now = Date.now()): boolean {
  return !lastAt || now - new Date(lastAt).getTime() >= 86_400_000;
}

/**
 * Optional password-encrypted backup (Web Crypto: PBKDF2-SHA256 → AES-GCM-256).
 * A lost password means the file cannot be restored — nothing is stored anywhere.
 */
export const ENC_APP = 'khotati-encrypted';
const ITER = 210_000;

export interface EncryptedBackup {
  app: typeof ENC_APP;
  v: 1;
  iter: number;
  salt: string;
  iv: string;
  data: string;
}

const b64 = (u: Uint8Array): string => btoa(String.fromCharCode(...u));
const unb64 = (s: string): Uint8Array => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function key(password: string, salt: Uint8Array, iter: number): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptBackup(json: string, password: string): Promise<EncryptedBackup> {
  if (password.length < 6) throw new Error('weak-password');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const k = await key(password, salt, ITER);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(json)));
  // chunked to avoid call-stack limits on big backups
  let bin = '';
  for (let i = 0; i < ct.length; i += 0x8000) bin += String.fromCharCode(...ct.subarray(i, i + 0x8000));
  return { app: ENC_APP, v: 1, iter: ITER, salt: b64(salt), iv: b64(iv), data: btoa(bin) };
}

export function isEncryptedBackup(x: unknown): x is EncryptedBackup {
  const o = x as Partial<EncryptedBackup> | null;
  return !!o && o.app === ENC_APP && o.v === 1 && typeof o.data === 'string' && typeof o.salt === 'string' && typeof o.iv === 'string';
}

/** Returns the plain JSON text, or null when the password is wrong / file damaged. */
export async function decryptBackup(f: EncryptedBackup, password: string): Promise<string | null> {
  try {
    const k = await key(password, unb64(f.salt), f.iter);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(f.iv) }, k, unb64(f.data));
    return new TextDecoder().decode(pt);
  } catch {
    return null;
  }
}

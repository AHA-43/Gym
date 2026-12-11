import { del, get, put } from '@vercel/blob';

/**
 * Opt-in encrypted cloud backup. The server only ever sees ciphertext, stored under a
 * hash of the user's recovery code; it cannot read the data or reverse the code.
 */
const PREFIX = 'backups/';
export const MAX_BYTES = 4_000_000; // Vercel function body limit is ~4.5 MB
export const validId = (x: unknown): x is string => typeof x === 'string' && /^[a-f0-9]{64}$/.test(x);
const pathFor = (id: string) => `${PREFIX}${id}.json`;

export async function saveBackup(id: string, payload: string): Promise<void> {
  await put(pathFor(id), payload, { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
}

export async function loadBackup(id: string): Promise<string | null> {
  const res = await get(pathFor(id), { access: 'private', useCache: false });
  if (!res || !res.stream) return null;
  return new Response(res.stream).text();
}

export async function removeBackup(id: string): Promise<void> {
  await del(pathFor(id));
}

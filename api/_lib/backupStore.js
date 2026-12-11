import { del, get, put } from '@vercel/blob';
/**
 * Opt-in encrypted cloud backup. The server only ever sees ciphertext, stored under a
 * hash of the user's recovery code; it cannot read the data or reverse the code.
 */
const PREFIX = 'backups/';
export const MAX_BYTES = 4_000_000; // Vercel function body limit is ~4.5 MB
export const validId = (x) => typeof x === 'string' && /^[a-f0-9]{64}$/.test(x);
const pathFor = (id) => `${PREFIX}${id}.json`;
export async function saveBackup(id, payload) {
    await put(pathFor(id), payload, { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
}
export async function loadBackup(id) {
    const res = await get(pathFor(id), { access: 'private', useCache: false });
    if (!res || !res.stream)
        return null;
    return new Response(res.stream).text();
}
export async function removeBackup(id) {
    await del(pathFor(id));
}

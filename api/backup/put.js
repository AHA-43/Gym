import { MAX_BYTES, saveBackup, validId } from '../_lib/backupStore.js';
import { readJson } from '../_lib/store.js';
/** Stores an already-encrypted backup. Body: { id: sha256-hex, payload: string (ciphertext JSON) }. */
export default async function handler(req, res) {
    if (req.method !== 'POST')
        return res.status(405).end();
    const body = readJson(req.body);
    if (!validId(body?.id) || typeof body.payload !== 'string' || body.payload.length > MAX_BYTES)
        return res.status(400).json({ error: 'invalid' });
    let enc = null;
    try {
        enc = JSON.parse(body.payload);
    }
    catch {
        /* handled below */
    }
    // Only encrypted khotati payloads are accepted (never plain health data).
    if (enc?.app !== 'khotati-encrypted' || enc.v !== 1)
        return res.status(400).json({ error: 'not-encrypted' });
    await saveBackup(body.id, body.payload);
    res.status(200).json({ ok: true });
}

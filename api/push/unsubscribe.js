import { deleteRecord, idFor, readJson } from '../_lib/store.js';
export default async function handler(req, res) {
    if (req.method !== 'POST')
        return res.status(405).end();
    const body = readJson(req.body);
    if (typeof body?.endpoint !== 'string')
        return res.status(400).json({ error: 'invalid' });
    await deleteRecord(idFor(body.endpoint)).catch(() => { });
    res.status(200).json({ ok: true });
}

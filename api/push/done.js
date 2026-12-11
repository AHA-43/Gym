import { idFor, loadRecord, readJson, saveRecord } from '../_lib/store.js';
/** She trained today → no nudge later today. */
export default async function handler(req, res) {
    if (req.method !== 'POST')
        return res.status(405).end();
    const body = readJson(req.body);
    if (typeof body?.endpoint !== 'string' || typeof body.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
        return res.status(400).json({ error: 'invalid' });
    }
    const rec = await loadRecord(idFor(body.endpoint));
    if (rec)
        await saveRecord({ ...rec, doneDate: body.date });
    res.status(200).json({ ok: true });
}

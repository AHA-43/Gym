import { REMINDER_AT, dayKind, daySeed, isDue, localNow, reminderMessage } from '../_lib/reminders.js';
import { allRecords, configurePush, deleteRecord, saveRecord, sendPush } from '../_lib/store.js';
/** Runs every hour (Vercel Cron). Sends each due daily reminder once. */
export default async function handler(req, res) {
    if (req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`)
        return res.status(401).end();
    configurePush();
    const now = new Date();
    let sent = 0;
    let removed = 0;
    for (const r of await allRecords()) {
        const local = localNow(now, r.tz);
        // Always 6:30 local, whatever time an older version of the app stored.
        if (!isDue({ ...r, ...REMINDER_AT }, local))
            continue;
        const msg = reminderMessage(r.name, dayKind(local.weekday), daySeed(local.date) + r.hour);
        try {
            if (await sendPush(r, msg)) {
                await saveRecord({ ...r, lastSent: local.date });
                sent++;
            }
            else {
                await deleteRecord(r.id);
                removed++;
            }
        }
        catch (e) {
            console.error('push failed', r.id, e.message);
        }
    }
    res.status(200).json({ sent, removed });
}

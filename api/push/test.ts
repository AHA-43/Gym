import type { VercelRequest, VercelResponse } from '@vercel/node';
import { dayKind, localNow, reminderMessage } from '../../src/shared/reminders.js';
import { configurePush, deleteRecord, idFor, loadRecord, readJson, sendPush } from '../_lib/store.js';

/** Sends one reminder right now so she can see how it looks. */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).end();
  const body = readJson(req.body) as { endpoint?: unknown } | null;
  if (typeof body?.endpoint !== 'string') return res.status(400).json({ error: 'invalid' });
  const rec = await loadRecord(idFor(body.endpoint));
  if (!rec) return res.status(404).json({ error: 'not-subscribed' });
  configurePush();
  const now = localNow(new Date(), rec.tz);
  const ok = await sendPush(rec, reminderMessage(rec.name, dayKind(now.weekday), Date.now() / 1000));
  if (!ok) await deleteRecord(rec.id);
  res.status(ok ? 200 : 410).json({ ok });
}

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { validRecordInput, type ReminderRecord } from '../_lib/reminders.js';
import { idFor, loadRecord, readJson, saveRecord } from '../_lib/store.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).end();
  const body = readJson(req.body);
  if (!validRecordInput(body)) return res.status(400).json({ error: 'invalid' });
  const id = idFor(body.subscription.endpoint);
  const prev = await loadRecord(id).catch(() => null);
  const rec: ReminderRecord = {
    id,
    subscription: body.subscription,
    hour: body.hour,
    minute: body.minute ?? 0,
    tz: body.tz,
    name: body.name.trim().slice(0, 30),
    days: body.days,
    lastSent: prev?.lastSent,
    doneDate: prev?.doneDate,
    createdAt: prev?.createdAt ?? Date.now(),
  };
  await saveRecord(rec);
  res.status(200).json({ ok: true, id });
}

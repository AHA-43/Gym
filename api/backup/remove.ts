import type { VercelRequest, VercelResponse } from '@vercel/node';
import { removeBackup, validId } from '../_lib/backupStore.js';
import { readJson } from '../_lib/store.js';

/** Turning the feature off deletes the server copy. */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).end();
  const body = readJson(req.body) as { id?: unknown } | null;
  if (!validId(body?.id)) return res.status(400).json({ error: 'invalid' });
  await removeBackup(body.id).catch(() => {});
  res.status(200).json({ ok: true });
}

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { loadBackup, validId } from '../_lib/backupStore.js';
import { readJson } from '../_lib/store.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).end();
  const body = readJson(req.body) as { id?: unknown } | null;
  if (!validId(body?.id)) return res.status(400).json({ error: 'invalid' });
  const payload = await loadBackup(body.id).catch(() => null);
  if (!payload) return res.status(404).json({ error: 'not-found' });
  res.status(200).json({ payload });
}

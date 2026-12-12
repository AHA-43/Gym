import type { VercelRequest, VercelResponse } from '@vercel/node';
import { parseJsonLoose, SYSTEM_PROMPTS, validBrief, validEmergency, validMeal, type AiTask } from './_lib/aiSchemas.js';
import { readJson } from './_lib/store.js';

/**
 * Optional AI layer (weekly brief, emergency plan, meal from text/photo). Needs ANTHROPIC_API_KEY or
 * GEMINI_API_KEY in the Vercel project; without one it answers 503 and the app uses its local fallback.
 * Receives only numbers / a meal description / a photo: never a name, an id or training history.
 * The endpoint is public, so it is capped: size limits, JSON-only answers, small max_tokens, and a
 * per-instance rate limit (best effort on serverless).
 */
const MAX_TEXT = 6000;
const MAX_IMAGE_B64 = 1_800_000; // ≈1.3 MB of JPEG
const WINDOW_MS = 60 * 60 * 1000;
const MAX_CALLS = 30;
const hits = new Map<string, number[]>();

function limited(ip: string): boolean {
  const now = Date.now();
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > MAX_CALLS;
}

async function askAnthropic(system: string, text: string, image?: { mime: string; data: string }): Promise<string | null> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  const content: unknown[] = [];
  if (image) content.push({ type: 'image', source: { type: 'base64', media_type: image.mime, data: image.data } });
  content.push({ type: 'text', text });
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: process.env.AI_MODEL || 'claude-haiku-5-5',
      max_tokens: 900,
      system,
      messages: [{ role: 'user', content }],
    }),
    signal: AbortSignal.timeout(25_000),
  });
  if (!r.ok) throw new Error(`anthropic ${r.status}`);
  const j = (await r.json()) as { content?: { type: string; text?: string }[] };
  return j.content?.find((c) => c.type === 'text')?.text ?? null;
}

async function askGemini(system: string, text: string, image?: { mime: string; data: string }): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const parts: unknown[] = [{ text }];
  if (image) parts.push({ inlineData: { mimeType: image.mime, data: image.data } });
  const model = process.env.AI_MODEL_GEMINI || 'gemini-2.0-flash';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts }],
      generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 900 },
    }),
    signal: AbortSignal.timeout(25_000),
  });
  if (!r.ok) throw new Error(`gemini ${r.status}`);
  const j = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  return j.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!process.env.ANTHROPIC_API_KEY && !process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'not-configured' });
  const ip = String(req.headers['x-forwarded-for'] ?? 'x')
    .split(',')[0]!
    .trim();
  if (limited(ip)) return res.status(429).json({ error: 'rate-limited' });

  const body = readJson(req.body) as { task?: unknown; text?: unknown; image?: unknown } | null;
  const task = body?.task as AiTask;
  if (task !== 'brief' && task !== 'emergency' && task !== 'meal') return res.status(400).json({ error: 'invalid' });
  const text = typeof body?.text === 'string' ? body.text.slice(0, MAX_TEXT) : '';
  let image: { mime: string; data: string } | undefined;
  if (body?.image !== undefined) {
    const m = typeof body.image === 'string' ? /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(body.image) : null;
    if (!m || m[2]!.length > MAX_IMAGE_B64 || task !== 'meal') return res.status(400).json({ error: 'invalid-image' });
    image = { mime: m[1]!, data: m[2]! };
  }
  if (!text && !image) return res.status(400).json({ error: 'empty' });

  try {
    const system = SYSTEM_PROMPTS[task];
    const raw = (await askAnthropic(system, text || 'حلّلي الصورة', image)) ?? (await askGemini(system, text || 'حلّلي الصورة', image));
    const parsed = raw ? parseJsonLoose(raw) : null;
    const ok = task === 'brief' ? validBrief(parsed) : task === 'emergency' ? validEmergency(parsed) : validMeal(parsed);
    if (!ok) return res.status(502).json({ error: 'bad-model-output' });
    res.status(200).json({ result: ok });
  } catch {
    res.status(502).json({ error: 'upstream' });
  }
}

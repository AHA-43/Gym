import { parseMealLocal } from '../logic/mealParser';
import { localEmergencyPlan, type EmergencyContext } from '../logic/emergencyPlan';
import { localBrief, type WeeklySummary } from '../logic/weeklyBrief';
import {
  parseJsonLoose,
  validBrief,
  validEmergency,
  validMeal,
  type AiTask,
  type Brief,
  type EmergencyPlan,
  type MealEstimate,
} from '../../api/_lib/aiSchemas';

/**
 * Optional AI layer. Every call has a local twin that runs offline, so the app never depends on it:
 * the AI is used only when she turned it on in settings, the phone is online, and the server has a
 * key; any failure falls back silently to the local result (and says which one it was).
 */
export type Source = 'ai' | 'local';
export interface Answer<T> {
  value: T;
  source: Source;
}

const TIMEOUT_MS = 25_000;

async function callAi<T>(
  enabled: boolean,
  task: AiTask,
  body: { text?: string; image?: string },
  validate: (x: unknown) => T | null,
): Promise<T | null> {
  if (!enabled || (typeof navigator !== 'undefined' && navigator.onLine === false)) return null;
  try {
    const r = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ task, ...body }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { result?: unknown };
    return validate(typeof j.result === 'string' ? parseJsonLoose(j.result) : j.result);
  } catch {
    return null;
  }
}

export async function weeklyBrief(summary: WeeklySummary, enabled: boolean): Promise<Answer<Brief>> {
  const ai = await callAi(enabled, 'brief', { text: JSON.stringify(summary) }, validBrief);
  return ai ? { value: ai, source: 'ai' } : { value: localBrief(summary), source: 'local' };
}

export async function emergencyPlan(text: string, ctx: EmergencyContext, enabled: boolean): Promise<Answer<EmergencyPlan>> {
  const ai = await callAi(
    enabled,
    'emergency',
    { text: `الظرف: ${text.slice(0, 600)}\nأسبوع البرنامج: ${ctx.week}\nحصة اليوم: ${ctx.nextDayId}` },
    validEmergency,
  );
  return ai ? { value: ai, source: 'ai' } : { value: localEmergencyPlan(text, ctx), source: 'local' };
}

export interface MealAnswer extends Answer<MealEstimate> {
  unknown: string[];
}

/** `image` is a data URL (already downscaled on the phone). */
export async function parseMeal(input: { text?: string; image?: string }, enabled: boolean): Promise<MealAnswer> {
  const ai = await callAi(enabled, 'meal', { text: input.text?.slice(0, 800), image: input.image }, validMeal);
  if (ai) return { value: ai, source: 'ai', unknown: [] };
  // A photo can't be read offline: fall back to whatever text came with it.
  const local = parseMealLocal(input.text ?? '');
  return { value: local.estimate, source: 'local', unknown: input.text ? local.unknown : ['صورة (تحتاج الذكاء الاصطناعي)'] };
}

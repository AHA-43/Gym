/**
 * Shared by the browser and the /api/ai function (no imports, no Node APIs): what the model must
 * return, how we validate it, and the prompts. Anything the model returns is untrusted text until it
 * passes these validators; a failure just means the app uses its local fallback.
 */
export interface Brief {
  wins: string;
  fixes: string;
  decision: string;
}
export interface EmergencyItem {
  nameAr: string;
  sets: number;
  repsAr: string;
  noteAr?: string;
}
export interface EmergencyPlan {
  titleAr: string;
  minutes: number;
  items: EmergencyItem[];
  tipAr?: string;
}
export interface MealItem {
  nameAr: string;
  qtyAr: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}
export interface MealEstimate {
  items: MealItem[];
  note?: string;
}

const str = (x: unknown, max: number): string | null => (typeof x === 'string' && x.trim() ? x.trim().slice(0, max) : null);
const num = (x: unknown, lo: number, hi: number): number | null => (typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi ? Math.round(x * 10) / 10 : null);
const obj = (x: unknown): Record<string, unknown> | null => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : null);

export function validBrief(x: unknown): Brief | null {
  const o = obj(x);
  const wins = str(o?.wins, 400);
  const fixes = str(o?.fixes, 400);
  const decision = str(o?.decision, 300);
  return wins && fixes && decision ? { wins, fixes, decision } : null;
}

export function validEmergency(x: unknown): EmergencyPlan | null {
  const o = obj(x);
  const titleAr = str(o?.titleAr, 80);
  const minutes = num(o?.minutes, 5, 120);
  if (!titleAr || minutes === null || !Array.isArray(o?.items)) return null;
  const items: EmergencyItem[] = [];
  for (const it of (o.items as unknown[]).slice(0, 8)) {
    const i = obj(it);
    const nameAr = str(i?.nameAr, 60);
    const sets = num(i?.sets, 1, 5);
    const repsAr = str(i?.repsAr, 30);
    if (!nameAr || sets === null || !repsAr) return null;
    items.push({ nameAr, sets: Math.round(sets), repsAr, noteAr: str(i?.noteAr, 120) ?? undefined });
  }
  return items.length >= 2 ? { titleAr, minutes: Math.round(minutes), items, tipAr: str(o?.tipAr, 200) ?? undefined } : null;
}

export function validMeal(x: unknown): MealEstimate | null {
  const o = obj(x);
  if (!Array.isArray(o?.items)) return null;
  const items: MealItem[] = [];
  for (const it of (o.items as unknown[]).slice(0, 12)) {
    const i = obj(it);
    const nameAr = str(i?.nameAr, 60);
    const kcal = num(i?.kcal, 0, 3000);
    const proteinG = num(i?.proteinG, 0, 250);
    const carbsG = num(i?.carbsG, 0, 400);
    const fatG = num(i?.fatG, 0, 250);
    if (!nameAr || kcal === null || proteinG === null || carbsG === null || fatG === null) return null;
    items.push({ nameAr, qtyAr: str(i?.qtyAr, 40) ?? '', kcal, proteinG, carbsG, fatG });
  }
  return items.length ? { items, note: str(o.note, 200) ?? undefined } : null;
}

/** The model sometimes wraps JSON in prose or code fences. */
export function parseJsonLoose(text: string): unknown {
  const t = text.trim();
  try {
    return JSON.parse(t);
  } catch {
    const a = t.indexOf('{');
    const b = t.lastIndexOf('}');
    if (a >= 0 && b > a) {
      try {
        return JSON.parse(t.slice(a, b + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

export type AiTask = 'brief' | 'emergency' | 'meal';

export const SYSTEM_PROMPTS: Record<AiTask, string> = {
  brief:
    'أنتِ مدرّبة لياقة داعمة تكتب لسيدة سعودية مبتدئة بلهجة سعودية بسيطة. ستصلك أرقام أسبوعها بصيغة JSON. اكتبي بريفًا قصيرًا من 3 نقاط فقط: wins (أبرز إنجازات الأسبوع)، fixes (نقاط تحتاج تعديل)، decision (قرار عملي واحد للأسبوع القادم). استخدمي الأرقام المعطاة فقط ولا تخترعي أرقامًا، بدون لوم أو عقاب، وبدون نصائح طبية. أعيدي JSON فقط بالشكل {"wins":"","fixes":"","decision":""}.',
  emergency:
    'أنتِ مدرّبة لياقة. ستصلك جملة تصف ظرفًا طارئًا (سفر، وقت ضيق، غياب أجهزة) وسياق اليوم. اقترحي حصة بديلة مؤقتة آمنة للمبتدئات (2–8 تمارين) تناسب الوقت والمعدات المذكورة، ولا تقترحي أوزانًا محددة. أعيدي JSON فقط: {"titleAr":"","minutes":0,"items":[{"nameAr":"","sets":0,"repsAr":"","noteAr":""}],"tipAr":""}.',
  meal:
    'أنتِ خبيرة تغذية. ستصلك وصف وجبة بالعربية أو صورة صحن. قدّري كل عنصر على حدة بالسعرات والبروتين والكارب والدهون (بالغرام) لحصة واقعية، وإذا الصورة أو الوصف غير واضح فقدّري بحذر وضعي ملاحظة قصيرة في note. أعيدي JSON فقط: {"items":[{"nameAr":"","qtyAr":"","kcal":0,"proteinG":0,"carbsG":0,"fatG":0}],"note":""}.',
};

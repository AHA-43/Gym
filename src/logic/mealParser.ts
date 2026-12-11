import { FOODS, type Food } from '../data/foods';
import type { MealEstimate } from '../../api/_lib/aiSchemas';

/** Arabic-aware normalisation: no diacritics, one alef, ة→ه, ى→ي, Arabic digits → 0-9. */
export function normalizeAr(s: string): string {
  return s
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/\s+/g, ' ')
    .trim();
}

/** `\b` knows nothing about Arabic letters, so word edges are spelled out. */
const word = (alts: string) => new RegExp(`(?<![\\u0621-\\u064A])(?:${alts})(?![\\u0621-\\u064A])`);
const WORD_QTY: [RegExp, number][] = [
  [word('بيضتين|حبتين|كوبين|شريحتين|ملعقتين|قطعتين|تمرتين|صحنين|اثنين|اثنتين|ثنتين'), 2],
  [word('ثلاث|ثلاثه|ثلاث'), 3],
  [word('اربع|اربعه'), 4],
  [word('خمس|خمسه'), 5],
  [word('نص|نصف'), 0.5],
  [word('ربع'), 0.25],
  [word('ثلث'), 0.33],
  [word('واحد|واحده'), 1],
];

export interface MealParse {
  estimate: MealEstimate;
  /** Segments she wrote that the table did not know. */
  unknown: string[];
}

function qtyOf(seg: string, food: Food): number {
  const grams = /(\d+(?:\.\d+)?)\s*(?:جرام|غرام|غم|جم|g)/.exec(seg);
  if (grams) return Number(grams[1]) / food.g;
  const n = /(\d+(?:\.\d+)?)/.exec(seg);
  if (n) return Number(n[1]);
  for (const [re, v] of WORD_QTY) if (re.test(seg)) return v;
  return 1;
}

export function parseMealLocal(text: string): MealParse {
  const segs = normalizeAr(text)
    .split(/[،,+\n]|\s+و\s*(?=\S)/)
    .map((s) => s.replace(/^و(?=[ء-ي])/, '').trim())
    .filter(Boolean);
  const keyed = FOODS.flatMap((f) => f.k.map((k) => ({ k, f }))).sort((a, b) => b.k.length - a.k.length);
  const items: MealEstimate['items'] = [];
  const unknown: string[] = [];
  for (const seg of segs) {
    const hit = keyed.find(({ k }) => seg.includes(k));
    if (!hit) {
      unknown.push(seg);
      continue;
    }
    const q = Math.min(20, qtyOf(seg, hit.f));
    const r = (x: number) => Math.round(x * q * 10) / 10;
    items.push({
      nameAr: hit.f.name,
      qtyAr: `${Math.round(q * 100) / 100} × ${hit.f.unit}`,
      kcal: Math.round(hit.f.kcal * q),
      proteinG: r(hit.f.p),
      carbsG: r(hit.f.c),
      fatG: r(hit.f.f),
    });
  }
  return { estimate: { items, note: 'تقدير تقريبي من جدول داخل التطبيق. عدّلي الأرقام لو تعرفينها.' }, unknown };
}

export function totals(e: MealEstimate) {
  const s = (f: (i: MealEstimate['items'][number]) => number) => Math.round(e.items.reduce((a, i) => a + f(i), 0));
  return { kcal: s((i) => i.kcal), proteinG: s((i) => i.proteinG), carbsG: s((i) => i.carbsG), fatG: s((i) => i.fatG) };
}

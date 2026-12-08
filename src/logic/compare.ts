/**
 * «يعني تقريبًا وزن …» — a fun comparison for the kg lifted in a session.
 * A ladder of everyday things; the one shown is picked from the rungs close to
 * the lifted weight and never repeats while other close rungs are unused.
 */
export interface Rung {
  id: string;
  kg: number;
  /** Arabic noun phrase after «وزن». */
  name: string;
  emoji: string;
}

export const LADDER: readonly Rung[] = [
  { id: 'cat', kg: 4, name: 'قطة', emoji: '🐈' },
  { id: 'watermelon', kg: 10, name: 'بطيخة كبيرة', emoji: '🍉' },
  { id: 'suitcase', kg: 25, name: 'شنطة سفر مليانة', emoji: '🧳' },
  { id: 'dog', kg: 40, name: 'كلب كبير', emoji: '🐕' },
  { id: 'sofa', kg: 60, name: 'كنبة', emoji: '🛋️' },
  { id: 'washer', kg: 80, name: 'غسالة', emoji: '🫧' },
  { id: 'fridge-small', kg: 100, name: 'ثلاجة صغيرة', emoji: '🧊' },
  { id: 'fridge', kg: 150, name: 'ثلاجة كبيرة', emoji: '🧊' },
  { id: 'lion', kg: 200, name: 'أسد', emoji: '🦁' },
  { id: 'piano', kg: 300, name: 'بيانو', emoji: '🎹' },
  { id: 'bear', kg: 450, name: 'دب قطبي', emoji: '🐻‍❄️' },
  { id: 'horse', kg: 500, name: 'حصان', emoji: '🐎' },
  { id: 'camel', kg: 600, name: 'جمل', emoji: '🐪' },
  { id: 'cow', kg: 800, name: 'بقرة', emoji: '🐄' },
  { id: 'car-small', kg: 1000, name: 'سيارة صغيرة', emoji: '🚗' },
  { id: 'hippo', kg: 1500, name: 'فرس نهر', emoji: '🦛' },
  { id: 'car-big', kg: 2000, name: 'سيارة كبيرة (دفع رباعي)', emoji: '🚙' },
  { id: 'rhino', kg: 3000, name: 'وحيد القرن', emoji: '🦏' },
  { id: 'elephant', kg: 4500, name: 'فيل', emoji: '🐘' },
  { id: 'bus', kg: 8000, name: 'باص مدرسة', emoji: '🚌' },
  { id: 'truck', kg: 12000, name: 'شاحنة نقل', emoji: '🚚' },
];

const byId = new Map(LADDER.map((r) => [r.id, r]));
export const rungById = (id: string): Rung | undefined => byId.get(id);

/** How far below the lifted weight a rung may be and still be «close» (0.4 → up to 2.5× off). */
const WINDOW = 0.4;

/** The phrase stays honest about the ratio: ≈, more than, about double. */
export function comparisonText(kg: number, r: Rung): string {
  const ratio = kg / r.kg;
  const lead = ratio <= 1.2 ? 'تقريبًا وزن' : ratio <= 1.7 ? 'أكثر من وزن' : 'حوالي ضعف وزن';
  return `${lead} ${r.name} ${r.emoji}`;
}

/**
 * @param recent ids shown in earlier sessions, most recent first
 * @param seed any stable number (e.g. the session start) so a session keeps its pick
 */
export function pickComparison(kg: number, recent: readonly string[], seed: number): { id: string; text: string } | null {
  if (!(kg >= LADDER[0]!.kg)) return null;
  const below = LADDER.filter((r) => r.kg <= kg).sort((a, b) => b.kg - a.kg);
  let cands = below.filter((r) => r.kg >= kg * WINDOW);
  if (cands.length === 0) cands = below.slice(0, 1);
  const fresh = cands.filter((r) => !recent.includes(r.id));
  let chosen: Rung;
  if (fresh.length > 0) {
    chosen = fresh[Math.abs(Math.floor(seed)) % fresh.length]!;
  } else {
    // All close rungs were used lately: reuse the one shown longest ago.
    chosen = [...cands].sort((a, b) => recent.indexOf(b.id) - recent.indexOf(a.id))[0]!;
  }
  return { id: chosen.id, text: comparisonText(kg, chosen) };
}

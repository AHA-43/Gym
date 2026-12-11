export interface PastMeal {
  text: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  approx: boolean;
}

/** Most frequently logged meals (by text), most common first; ties → most recent. */
export function frequentMeals(days: readonly { date: string; meals?: PastMeal[] }[], limit = 5): { meal: PastMeal; count: number }[] {
  const map = new Map<string, { meal: PastMeal; count: number; last: string }>();
  for (const d of days) {
    for (const m of d.meals ?? []) {
      const key = m.text.trim();
      if (!key) continue;
      const cur = map.get(key);
      if (cur) {
        cur.count++;
        if (d.date >= cur.last) {
          cur.last = d.date;
          cur.meal = m;
        }
      } else map.set(key, { meal: m, count: 1, last: d.date });
    }
  }
  return [...map.values()]
    .filter((x) => x.count >= 2)
    .sort((a, b) => b.count - a.count || b.last.localeCompare(a.last))
    .slice(0, limit)
    .map(({ meal, count }) => ({ meal, count }));
}

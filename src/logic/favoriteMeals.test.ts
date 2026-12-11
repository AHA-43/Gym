import { describe, expect, it } from 'vitest';
import { frequentMeals } from './favoriteMeals';

const m = (text: string, kcal = 300) => ({ text, kcal, proteinG: 20, carbsG: 30, fatG: 10, approx: true });
describe('frequentMeals', () => {
  it('returns only repeated meals, most frequent first', () => {
    const days = [
      { date: '2026-12-01', meals: [m('بيض وتوست'), m('رز ودجاج')] },
      { date: '2026-12-02', meals: [m('بيض وتوست')] },
      { date: '2026-12-03', meals: [m('بيض وتوست'), m('رز ودجاج'), m('سلطة')] },
    ];
    const r = frequentMeals(days);
    expect(r.map((x) => x.meal.text)).toEqual(['بيض وتوست', 'رز ودجاج']);
    expect(r[0]!.count).toBe(3);
  });
  it('handles empty', () => expect(frequentMeals([])).toEqual([]));
});

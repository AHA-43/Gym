import { describe, expect, it } from 'vitest';
import { splitRanges } from './ui';

describe('bidi range isolation', () => {
  it('isolates ranges, products and percentages', () => {
    expect(splitRanges('من أسبوع 5: 40–45 د')).toEqual(['من أسبوع 5: ', '40–45', ' د']);
    expect(splitRanges('30 ث سريع + 90 ث خفيف × 6–8')[1]).toBe('6–8');
    expect(splitRanges('رفرفة جانبي 3 × 12–15 ·')[1]).toBe('3 × 12–15');
    expect(splitRanges('الطبيعي 18–28%')[1]).toBe('18–28%');
    expect(splitRanges('−1.5 إلى −3 سم')).toEqual(['', '−1.5', ' إلى ', '−3', ' سم']);
    expect(splitRanges('الهدف 40+ كجم')[1]).toBe('40+');
    expect(splitRanges('+100 جرام')[1]).toBe('+100');
  });
  it('leaves plain text alone', () => {
    expect(splitRanges('يلا نبدأ')).toEqual(['يلا نبدأ']);
  });
});

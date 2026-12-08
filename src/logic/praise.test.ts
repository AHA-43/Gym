import { describe, expect, it } from 'vitest';
import { CLOSERS, PRAISE, PRAISE_PR, pickFresh } from './praise';

describe('praise lists', () => {
  it('no duplicates, no leftovers the user removed', () => {
    for (const l of [PRAISE, PRAISE_PR, CLOSERS]) expect(new Set(l).size).toBe(l.length);
    const all = [...PRAISE, ...PRAISE_PR, ...CLOSERS].join(' ');
    for (const banned of ['يا بعد حيي', 'تسلمين', 'نار', 'أبدعتي', 'وحش', 'أحسنتي', 'تستاهلين', 'هنيئًا']) expect(all).not.toContain(banned);
  });
  it('the approved words are in', () => {
    expect(PRAISE).toEqual(expect.arrayContaining(['شطورة!', 'على القوة!', 'كفو!', 'عافية عليك!', 'كسرتي الحديد!']));
    expect(PRAISE_PR).toEqual(expect.arrayContaining(['بطلة!', 'جبّارة!']));
  });
});

describe('pickFresh', () => {
  it('never repeats within the avoided window', () => {
    const recent: string[] = [];
    for (let i = 0; i < 60; i++) {
      const w = pickFresh(PRAISE, recent, i * 7 + 3);
      expect(recent.slice(0, 8)).not.toContain(w);
      recent.unshift(w);
    }
  });
  it('works with a tiny list and is stable for a seed', () => {
    expect(pickFresh(['a', 'b'], ['a'], 0)).toBe('b');
    expect(pickFresh(['a'], ['a'], 0)).toBe('a');
    expect(pickFresh(PRAISE, ['كفو!'], 5)).toBe(pickFresh(PRAISE, ['كفو!'], 5));
  });
});

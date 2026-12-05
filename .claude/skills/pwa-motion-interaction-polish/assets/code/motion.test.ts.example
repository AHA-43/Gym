import { describe, expect, it } from 'vitest';
import { countValue, easeOutExpo, navDirection, staggerDelay } from './motion';

describe('navDirection', () => {
  it('tab bar siblings cross-fade', () => {
    expect(navDirection('/', '/progress')).toBe('tab');
    expect(navDirection('/more', '/habits')).toBe('tab');
  });
  it('drilling deeper goes forward, up goes back', () => {
    expect(navDirection('/more', '/more/settings')).toBe('forward');
    expect(navDirection('/more/exercises', '/more/exercises/squat')).toBe('forward');
    expect(navDirection('/more/exercises/squat', '/more/exercises')).toBe('back');
    expect(navDirection('/more/settings', '/more')).toBe('back');
  });
  it('sessions rise as a modal and fall back to a fade', () => {
    expect(navDirection('/train', '/workout')).toBe('modal');
    expect(navDirection('/', '/home-workout')).toBe('modal');
    expect(navDirection('/workout', '/summary/abc')).toBe('tab');
    expect(navDirection('/summary/abc', '/')).toBe('tab');
  });
  it('same path or browser back never double-animates', () => {
    expect(navDirection('/', '/')).toBe('none');
    expect(navDirection('/more/settings', '/more', true)).toBe('none');
  });
});

describe('count-up maths', () => {
  it('eases monotonically from 0 to 1', () => {
    expect(easeOutExpo(0)).toBe(0);
    expect(easeOutExpo(1)).toBe(1);
    let prev = 0;
    for (let i = 1; i <= 20; i++) {
      const v = easeOutExpo(i / 20);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
  });
  it('lands exactly on the target and handles counting down', () => {
    expect(countValue(0, 7500, 900, 900)).toBe(7500);
    expect(countValue(0, 7500, 5000, 900)).toBe(7500);
    expect(countValue(100, 40, 0, 900)).toBe(100);
    expect(countValue(100, 40, 450, 900)).toBeLessThan(100);
    expect(countValue(100, 40, 450, 900)).toBeGreaterThan(40);
    expect(countValue(3, 9, 10, 0)).toBe(9);
  });
});

describe('staggerDelay', () => {
  it('caps the cascade', () => {
    expect(staggerDelay(0)).toBe(0);
    expect(staggerDelay(3)).toBe(135);
    expect(staggerDelay(40)).toBe(360);
    expect(staggerDelay(-2)).toBe(0);
  });
});

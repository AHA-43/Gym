import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PHOTO_CREDITS, allAttributions, photoNoteFor } from './photoCredits';

const dir = resolve(__dirname, '../assets/exercises');

describe('photo credits', () => {
  it('every credited image has a file, a clear source and license, and a gender', () => {
    for (const [id, e] of Object.entries(PHOTO_CREDITS)) {
      for (const [slot, c] of Object.entries(e.images)) {
        expect(existsSync(resolve(dir, id, `${slot}.jpg`)), `${id}/${slot}.jpg`).toBe(true);
        expect(c.author, id).toBeTruthy();
        expect(c.license, id).toBeTruthy();
        expect(c.licenseUrl, id).toMatch(/^https:\/\//);
        expect(c.sourceUrl, id).toMatch(/^https:\/\//);
        expect(['female', 'male', 'none', 'unknown']).toContain(c.modelGender);
        expect(typeof c.aiGenerated).toBe('boolean');
      }
    }
  });
  it('near-match notes come in both languages', () => {
    for (const [id, e] of Object.entries(PHOTO_CREDITS)) {
      expect(!!e.photoNote_ar, id).toBe(!!e.photoNote_en);
    }
    expect(photoNoteFor('lateral-raise')?.ar).toContain('دمبل');
    expect(photoNoteFor('bird-dog')).toBeUndefined();
  });
  it('lists attribution-required photos once per exercise and author', () => {
    const list = allAttributions();
    expect(list.map((x) => x.id).sort()).toEqual(['bird-dog', 'cable-lateral-raise', 'high-foot-leg-press', 'pilates-mat']);
    expect(list.every((x) => x.credit.license.startsWith('CC BY'))).toBe(true);
  });
});

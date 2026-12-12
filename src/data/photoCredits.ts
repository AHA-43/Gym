import credits from './photoCredits.json';

export interface PhotoCredit {
  author: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
  modelGender: 'female' | 'male' | 'none' | 'unknown';
  aiGenerated: boolean;
}
interface Entry {
  photoNote_ar?: string;
  photoNote_en?: string;
  images: Record<string, PhotoCredit>;
}

const all = credits as unknown as Record<string, Entry>;

/** Short caption for near-match photos (same movement, different equipment). Exact matches have none. */
export function photoNoteFor(id: string): { ar: string; en: string } | undefined {
  const e = all[id];
  return e?.photoNote_ar && e.photoNote_en ? { ar: e.photoNote_ar, en: e.photoNote_en } : undefined;
}

const isPublicDomain = (c: PhotoCredit) => /public domain|unlicense|cc0/i.test(c.license);

/** Credits that need attribution (anything that is not public domain), one line per author + license + exercise. */
export function attributionFor(id: string): PhotoCredit[] {
  const seen = new Set<string>();
  return Object.values(all[id]?.images ?? {}).filter((c) => {
    if (isPublicDomain(c) || seen.has(c.author + c.license)) return false;
    seen.add(c.author + c.license);
    return true;
  });
}

/** Every attribution-required image across the app, for the Credits screen. */
export function allAttributions(): { id: string; credit: PhotoCredit }[] {
  return Object.keys(all).flatMap((id) => attributionFor(id).map((credit) => ({ id, credit })));
}

export const PHOTO_CREDITS = all;

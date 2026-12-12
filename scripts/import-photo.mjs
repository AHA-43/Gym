#!/usr/bin/env node
/**
 * Add ONE licensed photo (not from free-exercise-db) to an exercise and record its credit.
 *
 *   node scripts/import-photo.mjs <myId> <slot 0|1> <file-or-url> \
 *     --author "Name" --license "CC BY 2.0" --license-url https://… --source-url https://… \
 *     [--gender female|male|none] [--ai] [--note-ar "…"] [--note-en "…"] [--photo-only]
 *
 * - Resizes to ≈800px JPG (q80) → src/assets/exercises/<myId>/<slot>.jpg (bundled, no hotlinking).
 * - Appends the credit to src/data/photoCredits.json (shown on the Credits screen unless public domain).
 * - --note-ar/--note-en: short caption under the photo for near-matches (stored as photoNote_ar / photoNote_en).
 * - --ai: the image is AI-generated (must be made from a real reference photo; marked in the data).
 * - Keeps the app's own name, steps and tips: the exercise gets a "photoOnly" entry in exerciseInfo.generated.json.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CREDITS = resolve(root, 'src/data/photoCredits.json');
const INFO = resolve(root, 'src/data/exerciseInfo.generated.json');
const readJson = async (p, d) =>
  readFile(p, 'utf8')
    .then(JSON.parse)
    .catch(() => d);

const [id, slot, src, ...rest] = process.argv.slice(2);
if (!id || !['0', '1'].includes(slot) || !src) {
  console.error('usage: see header of this file');
  process.exit(1);
}
const opt = (k) => {
  const i = rest.indexOf(`--${k}`);
  return i >= 0 ? rest[i + 1] : undefined;
};
const flag = (k) => rest.includes(`--${k}`);
for (const k of ['author', 'license', 'license-url', 'source-url']) {
  if (!opt(k)) {
    console.error(`missing --${k} (every photo needs a clear source and license)`);
    process.exit(1);
  }
}

const bytes = /^https?:/.test(src)
  ? Buffer.from(await (await fetch(src, { headers: { 'user-agent': 'image-fetch-script/1.0' } })).arrayBuffer())
  : await readFile(src);
const dir = resolve(root, 'src/assets/exercises', id);
await mkdir(dir, { recursive: true });
await sharp(bytes)
  .rotate()
  .resize({ width: 800, withoutEnlargement: true })
  .jpeg({ quality: 80, mozjpeg: true })
  .toFile(resolve(dir, `${slot}.jpg`));

const credits = await readJson(CREDITS, {});
const entry = (credits[id] ??= { images: {} });
entry.images[slot] = {
  author: opt('author'),
  license: opt('license'),
  licenseUrl: opt('license-url'),
  sourceUrl: opt('source-url'),
  modelGender: opt('gender') ?? 'unknown',
  aiGenerated: flag('ai'),
};
if (opt('note-ar')) entry.photoNote_ar = opt('note-ar');
if (opt('note-en')) entry.photoNote_en = opt('note-en');
await writeFile(CREDITS, JSON.stringify(credits, null, 2) + '\n');

const info = await readJson(INFO, {});
const n = Object.keys(entry.images).length;
info[id] = { ...(info[id] ?? {}), media: 'photo', images: n, photoOnly: true };
await writeFile(INFO, JSON.stringify(info, null, 2) + '\n');
console.log(`ok ${id}/${slot}.jpg (${opt('license')}, ${opt('author')})`);

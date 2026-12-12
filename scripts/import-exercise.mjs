#!/usr/bin/env node
/**
 * Photos + data from free-exercise-db (public domain) for the app's exercises.
 *
 *   node scripts/import-exercise.mjs --all                    import every entry with status "import" in exercise-map.json
 *   node scripts/import-exercise.mjs --ids a,b                import specific ids from the map (any status)
 *   node scripts/import-exercise.mjs <datasetId> <myId>       add ONE new exercise (writes the map entry too)
 *
 * Output: src/assets/exercises/<myId>/0.jpg + 1.jpg (≈800px wide, q80),
 *         src/data/exerciseInfo.generated.json (level, equipment, instructions…),
 *         exercise-map.json. Arabic fields live in src/data/exerciseInfoAr.ts — a TODO is printed.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MAP = resolve(root, 'exercise-map.json');
const INFO = resolve(root, 'src/data/exerciseInfo.generated.json');
const RAW = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main';

const readJson = async (p, fallback) => {
  try {
    return JSON.parse(await readFile(p, 'utf8'));
  } catch {
    return fallback;
  }
};

const args = process.argv.slice(2);
const map = await readJson(MAP, {});
const info = await readJson(INFO, {});

let jobs = [];
if (args[0] === '--all')
  jobs = Object.entries(map)
    .filter(([, v]) => v.status === 'import')
    .map(([id, v]) => [id, v.dataset]);
else if (args[0] === '--ids') jobs = args[1].split(',').map((id) => [id, map[id]?.dataset]);
else if (args.length === 2 && !args[0].startsWith('-')) {
  jobs = [[args[1], args[0]]];
  map[args[1]] = { dataset: args[0], confidence: 'high', status: 'import' };
} else {
  console.error('usage: see header of this file');
  process.exit(1);
}

const all = await (await fetch(`${RAW}/dist/exercises.json`)).json();
const byId = new Map(all.map((e) => [e.id, e]));

for (const [id, dsId] of jobs) {
  const ex = dsId && byId.get(dsId);
  if (!ex) {
    console.warn(`skip ${id}: dataset entry ${dsId} not found`);
    continue;
  }
  const dir = resolve(root, 'src/assets/exercises', id);
  await mkdir(dir, { recursive: true });
  let n = 0;
  for (let i = 0; i < Math.min(2, ex.images.length); i++) {
    const res = await fetch(`${RAW}/exercises/${ex.images[i]}`);
    if (!res.ok) throw new Error(`${ex.images[i]}: HTTP ${res.status}`);
    await sharp(Buffer.from(await res.arrayBuffer()))
      .resize({ width: 800, withoutEnlargement: true })
      .jpeg({ quality: 80, mozjpeg: true })
      .toFile(resolve(dir, `${i}.jpg`));
    n++;
  }
  // photoOnly: the photo is a visual only; the app keeps its own name, equipment and instructions.
  info[id] = map[id]?.photoOnly
    ? { datasetId: ex.id, media: n > 0 ? 'photo' : 'svg', images: n, photoOnly: true }
    : {
        datasetId: ex.id,
        media: n > 0 ? 'photo' : 'svg',
        images: n,
        level: ex.level,
        equipment: ex.equipment,
        mechanic: ex.mechanic,
        force: ex.force,
        category: ex.category,
        primaryMuscles: ex.primaryMuscles,
        secondaryMuscles: ex.secondaryMuscles,
        instructions: ex.instructions,
      };

  console.log(`ok   ${id} ← ${ex.id} (${n} photo${n === 1 ? '' : 's'})`);
  if (!map[id]?.photoOnly) console.log(`     TODO: add Arabic (instructions_ar, tips) for "${id}" in src/data/exerciseInfoAr.ts`);
}

await writeFile(MAP, JSON.stringify(map, null, 2) + '\n');
await writeFile(INFO, JSON.stringify(info, null, 2) + '\n');

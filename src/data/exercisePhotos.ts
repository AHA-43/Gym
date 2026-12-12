/** Real exercise photos dropped into src/assets/exercises/<id>.(jpg|webp|png) and <id>-2.* (end position). */
const files = import.meta.glob('../assets/exercises/*.{jpg,jpeg,webp,png}', { eager: true, import: 'default', query: '?url' }) as Record<string, string>;

const byId = new Map<string, string[]>();
for (const [path, url] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
  const m = /\/([^/]+?)(-2)?\.(?:jpe?g|webp|png)$/.exec(path);
  if (!m) continue;
  const id = m[1]!;
  const list = byId.get(id) ?? [];
  if (m[2]) list.push(url);
  else list.unshift(url);
  byId.set(id, list);
}

/** [start, end?] photo URLs for an exercise id; empty when none were added. */
export function photosFor(id: string): readonly string[] {
  return byId.get(id) ?? [];
}

/** Real photos: src/assets/exercises/<id>/0.jpg (start) and 1.jpg (end). Bundled, so they work offline. */
const files = import.meta.glob('../assets/exercises/*/*.{jpg,jpeg,webp,png}', { eager: true, import: 'default', query: '?url' }) as Record<
  string,
  string
>;

const byId = new Map<string, [string?, string?]>();
for (const [path, url] of Object.entries(files)) {
  const m = /\/exercises\/([^/]+)\/([01])\.[a-z]+$/.exec(path);
  if (!m) continue;
  const slot = byId.get(m[1]!) ?? [];
  slot[Number(m[2])] = url;
  byId.set(m[1]!, slot);
}

/** [start, end?] photo URLs; empty when the exercise has no photo (keeps its SVG). */
export function photosFor(id: string): readonly string[] {
  const s = byId.get(id);
  return s ? s.filter((u): u is string => !!u) : [];
}

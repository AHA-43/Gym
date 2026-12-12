import { photosFor } from '../data/exercisePhotos';

/** Real photos (start / end position) when provided; renders nothing otherwise. */
export function ExercisePhotos({ id, name }: { id: string; name: string }) {
  const urls = photosFor(id);
  if (urls.length === 0) return null;
  return (
    <div className="mt-2 grid grid-cols-2 gap-2" data-testid="exercise-photos">
      {urls.slice(0, 2).map((u, i) => (
        <figure key={u} className="overflow-hidden rounded-xl bg-surface shadow-soft">
          <img src={u} alt={`${name} — ${i === 0 ? 'البداية' : 'النهاية'}`} loading="lazy" decoding="async" className="aspect-[4/3] w-full object-cover" />
          <figcaption className="py-1 text-center text-caption text-muted">{i === 0 ? 'البداية' : 'النهاية'}</figcaption>
        </figure>
      ))}
    </div>
  );
}

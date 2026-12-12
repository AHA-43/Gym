import { useEffect, useState } from 'react';
import type { IllustrationKey } from '../data/types';
import { photosFor } from '../data/exercisePhotos';
import { Illustration } from '../archive/Illustration';

const FRAME_MS = 1000;
const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Exercise picture. With real photos (src/assets/exercises/<id>/0.jpg, 1.jpg):
 *   - `animate`: start/end photos crossfade every second; tap pauses/resumes; «البداية / النهاية» label.
 *   - otherwise (thumbnails): the start photo, cropped.
 * Without photos it renders the old SVG illustration exactly as before.
 */
export function ExerciseMedia({
  id,
  name,
  className,
  title,
  animate,
  loop,
  inert,
  muscles,
}: {
  id: string;
  name: IllustrationKey;
  className?: string;
  title?: string;
  animate?: boolean;
  /** Photos loop even where the SVG only plays on first view. */
  loop?: boolean;
  /** Inside another button: loop without its own tap-to-pause button (no nested controls). */
  inert?: boolean;
  muscles?: boolean;
}) {
  const photos = photosFor(id);
  if (photos.length === 0) return <Illustration name={name} className={className} title={title} animate={animate} muscles={muscles} />;
  if (!animate && !loop) {
    return (
      <img
        src={photos[0]}
        alt={title ?? ''}
        aria-hidden={title ? undefined : true}
        loading="lazy"
        decoding="async"
        className={`${className ?? ''} aspect-[8/5] object-cover`}
      />
    );
  }
  return <PhotoLoop photos={photos} title={title} className={className} inert={inert} />;
}

function PhotoLoop({
  photos,
  title,
  className,
  inert,
}: {
  photos: readonly string[];
  title?: string;
  className?: string;
  inert?: boolean;
}) {
  const two = photos.length > 1;
  const [frame, setFrame] = useState(0);
  const [paused, setPaused] = useState(() => reduced());
  useEffect(() => {
    if (!two || paused) return;
    const t = window.setInterval(() => setFrame((f) => (f === 0 ? 1 : 0)), FRAME_MS);
    return () => window.clearInterval(t);
  }, [two, paused]);

  const label = frame === 0 ? 'البداية' : 'النهاية';
  const body = (
    <>
      {photos.slice(0, 2).map((u, i) => (
        <img
          key={u}
          src={u}
          alt={i === 0 ? (title ? `${title} — البداية` : '') : title ? `${title} — النهاية` : ''}
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ease-in-out"
          style={{ opacity: i === frame ? 1 : 0 }}
        />
      ))}
      {two && !inert && (
        <span
          className="absolute bottom-2 start-2 rounded-full bg-navy/70 px-2.5 py-0.5 text-caption font-semibold text-white"
          data-testid="media-label"
        >
          {label}
        </span>
      )}
      {two && !inert && paused && (
        <span className="absolute end-2 top-2 rounded-full bg-navy/70 px-2 py-0.5 text-caption text-white">متوقف</span>
      )}
    </>
  );
  const box = `relative aspect-[8/5] overflow-hidden bg-surface ${className ?? ''}`;
  if (!two || inert)
    return (
      <div className={box} role={title ? 'img' : undefined} aria-label={title} data-testid="photo-media">
        {body}
      </div>
    );
  return (
    <button
      type="button"
      className={`${box} block w-full`}
      onClick={() => setPaused((p) => !p)}
      aria-label={`${title ?? 'صورة التمرين'}: ${paused ? 'تشغيل' : 'إيقاف مؤقت'}`}
      data-testid="photo-media"
    >
      {body}
    </button>
  );
}

import { attributionFor, photoNoteFor } from '../data/photoCredits';

/** Near-match photos say so under the picture; photos that need attribution credit their author. */
export function PhotoCaption({ id }: { id: string }) {
  const note = photoNoteFor(id);
  const credit = attributionFor(id)[0];
  if (!note && !credit) return null;
  return (
    <div className="mt-2 space-y-1" data-testid="photo-caption">
      {note && (
        <p className="text-caption text-muted" data-testid="photo-note">
          {note.ar}
          <span className="block" lang="en" dir="ltr">
            {note.en}
          </span>
        </p>
      )}
      {credit && (
        <p className="text-caption text-muted" lang="en" dir="ltr" data-testid="photo-credit">
          Photo: {credit.author} ·{' '}
          <a href={credit.sourceUrl} target="_blank" rel="noreferrer" className="underline">
            {credit.license}
          </a>
        </p>
      )}
    </div>
  );
}

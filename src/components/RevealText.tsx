import { cx } from './ui';

/**
 * Blur-to-focus reveal, one WORD at a time. (Never per letter: Arabic letters join, and
 * splitting them would break the shaping.) Real spaces stay between words for screen readers.
 */
export function RevealText({ text, gradient, className }: { text: string; gradient?: boolean; className?: string }) {
  const words = text.split(' ').filter(Boolean);
  return (
    <span className={className}>
      {words.map((w, i) => (
        <span key={`${w}-${i}`}>
          <span className={cx(gradient ? 'word-gradient' : 'word-reveal')} style={{ ['--i' as string]: i }}>
            {w}
          </span>
          {i < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </span>
  );
}

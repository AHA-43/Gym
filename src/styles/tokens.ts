/**
 * Design tokens — single source for Tailwind and inline SVG.
 * Text colours ("ink") are darkened shades that pass WCAG AA (≥ 4.5:1) on
 * white, #F8FAFD, blue-100 and pink-100 (measured: see docs/03-design-system.md).
 * The brand pastels (blue-500, pink-400/600) are for fills, icons and
 * illustrations, never body text.
 */
export const colors = {
  navy: '#2E3A59', // primary text & primary button (11.3:1 on white)
  muted: '#56627C', // secondary text (6.1:1 on white, 5.1:1 on pink-100)
  bg: '#FFF7FA', // soft blush (feminine, calm)
  surface: '#FFFFFF',
  line: '#E3E8F0',
  blue: { 100: '#E3F0FB', 300: '#A9CDEE', 500: '#6EA8DC', ink: '#2A649A' },
  pink: { 100: '#FDE3EB', 400: '#EE8FAA', 600: '#D9688A', ink: '#A8395C' },
  success: { DEFAULT: '#1F7A4D', bg: '#E3F4EA' },
  warning: { DEFAULT: '#9A5B00', bg: '#FFF1D6' },
  danger: { DEFAULT: '#B42318', bg: '#FDE8E6' },
} as const;

/** px / line-height. Never below 13 px. */
export const typeScale = {
  display: ['2.5rem', { lineHeight: '3rem', fontWeight: '700' }],
  title: ['1.5rem', { lineHeight: '2.125rem', fontWeight: '700' }],
  heading: ['1.125rem', { lineHeight: '1.75rem', fontWeight: '600' }],
  body: ['1rem', { lineHeight: '1.6' }],
  caption: ['0.8125rem', { lineHeight: '1.25rem' }],
} as const;

export const radius = { sm: '12px', md: '16px', lg: '20px', xl: '24px' } as const;

export const shadow = {
  soft: '0 1px 2px rgba(168,57,92,.05), 0 6px 18px rgba(168,57,92,.08)',
  lift: '0 2px 6px rgba(168,57,92,.10), 0 14px 34px rgba(168,57,92,.16)',
} as const;

export const motion = { fast: '150ms', base: '200ms', slow: '250ms', ease: 'cubic-bezier(0.2, 0.8, 0.2, 1)' } as const;

/** Minimum tap targets (Fitts): 48 px everywhere, 56 px for primary actions. */
export const tap = { min: '48px', primary: '56px' } as const;

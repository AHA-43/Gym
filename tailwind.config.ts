import type { Config } from 'tailwindcss';
import { colors, motion, radius, shadow, tap, typeScale } from './src/styles/tokens';

const v = (name: string) => `rgb(var(--c-${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#FFFFFF',
      navy: v('navy'),
      muted: v('muted'),
      bg: v('bg'),
      surface: v('surface'),
      line: v('line'),
      blue: { 100: v('blue-100'), 300: v('blue-300'), 500: v('blue-500'), ink: v('blue-ink') },
      pink: { 100: v('pink-100'), 400: v('pink-400'), 600: v('pink-600'), ink: v('pink-ink') },
      success: { DEFAULT: v('success'), bg: v('success-bg') },
      warning: { DEFAULT: v('warning'), bg: v('warning-bg') },
      danger: { DEFAULT: v('danger'), bg: v('danger-bg') },
      // Fixed solids for filled backgrounds under white text (same in both themes).
      rose: colors.pink.ink,
      sky: colors.blue.ink,
      leaf: colors.success.DEFAULT,
      ink: colors.navy,
    },
    fontFamily: { sans: ['"Thmanyah Sans"', 'system-ui', 'sans-serif'] },
    extend: {
      fontSize: typeScale as unknown as Record<string, [string, Record<string, string>]>,
      borderRadius: radius,
      boxShadow: shadow,
      minHeight: { tap: tap.min, 'tap-lg': tap.primary },
      minWidth: { tap: tap.min, 'tap-lg': tap.primary },
      transitionDuration: { fast: motion.fast, base: motion.base, slow: motion.slow },
      transitionTimingFunction: { out: motion.ease },
    },
  },
  plugins: [],
} satisfies Config;

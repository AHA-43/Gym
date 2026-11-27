import type { Config } from 'tailwindcss';
import { colors, motion, radius, shadow, tap, typeScale } from './src/styles/tokens';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#FFFFFF',
      ...colors,
    },
    fontFamily: { sans: ['"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'] },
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

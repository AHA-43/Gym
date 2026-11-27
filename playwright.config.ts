import { defineConfig } from '@playwright/test';

/** Key flows at iPhone sizes, RTL Arabic. Run `npm run build` first. */
export default defineConfig({
  testDir: './tests',
  timeout: 45_000,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173',
    locale: 'ar',
    isMobile: true,
    hasTouch: true,
    trace: 'off',
    reducedMotion: 'reduce',
  },
  projects: [
    { name: 'iphone-390x844', use: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 } },
    { name: 'iphone-375x667', use: { viewport: { width: 375, height: 667 }, deviceScaleFactor: 1 } },
  ],
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
  },
});

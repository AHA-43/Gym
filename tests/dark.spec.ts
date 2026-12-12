import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { setup } from './helpers';

test.use({ colorScheme: 'dark' });

const PAGES = [
  '/',
  '/train',
  '/progress',
  '/progress?tab=body',
  '/progress?tab=badges',
  '/habits',
  '/more',
  '/more/settings',
  '/more/exercises',
  '/more/smart-lab',
  '/more/analytics',
  '/home-workout',
];

test('dark mode: contrast and a11y on key screens', async ({ page }) => {
  await setup(page);
  expect(
    await page.evaluate(() => document.documentElement.classList.contains('dark') || matchMedia('(prefers-color-scheme: dark)').matches),
  ).toBe(true);
  for (const path of PAGES) {
    await page.goto(path);
    await page.waitForTimeout(300);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const bad = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(
      bad.map(
        (v) =>
          `${path}: ${v.id} ${v.nodes
            .slice(0, 3)
            .map((n) => n.target.join(' '))
            .join(' | ')}`,
      ),
    ).toEqual([]);
  }
});

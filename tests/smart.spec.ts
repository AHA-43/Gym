import { expect, test } from '@playwright/test';
import { setup } from './helpers';

test('smart lab: every scenario makes the engine give its expected decision', async ({ page }) => {
  await setup(page, '2026-12-14');
  await page.goto('/more/smart-lab?date=2026-12-14');
  await page.locator('[data-scenario]').first().waitFor();
  const ids = await page.locator('[data-scenario]').evaluateAll((els) => els.map((e) => e.getAttribute('data-scenario')!));
  expect(ids.length).toBeGreaterThanOrEqual(8);
  for (const id of ids) {
    await page.locator(`[data-scenario="${id}"]`).click();
    await expect(page.locator('[data-lab-check]')).toContainText('✓');
  }
});

test('smart lab: shows at most 2 recs, rest expandable; apply is a demo only', async ({ page }) => {
  await setup(page, '2026-12-14');
  await page.goto('/more/smart-lab?date=2026-12-14');
  await page.locator('[data-scenario="progress-ready"]').click();
  await expect(page.getByText('توصيات خطتي الذكية')).toBeVisible();
  expect(await page.locator('[data-rec]').count()).toBeLessThanOrEqual(2);
  await page.locator('[data-rec]').first().getByRole('button').first().click();
  await expect(page.getByRole('status').filter({ hasText: 'تجربة' })).toBeVisible();
});

test('nutrition card exists on habits with goal control', async ({ page }) => {
  await setup(page, '2026-12-14');
  await page.goto('/habits?date=2026-12-14');
  await expect(page.getByText('تنشيف').first()).toBeVisible();
});

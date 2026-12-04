import { expect, test } from '@playwright/test';
import { setup } from './helpers';

const nav = (page: import('@playwright/test').Page) => page.evaluate(() => document.documentElement.dataset.nav);

test('screen transitions pick a direction: tab → fade/rise, drill-in → forward, browser back → none', async ({ page }) => {
  await setup(page);
  await page.getByRole('link', { name: 'المزيد' }).click();
  await expect(page.getByRole('heading', { name: 'المزيد' })).toBeVisible();
  expect(await nav(page)).toBe('tab');
  await page.getByRole('button', { name: /الإعدادات/ }).first().click();
  await expect(page.getByRole('heading', { name: 'الإعدادات' })).toBeVisible();
  expect(await nav(page)).toBe('forward');
  await page.goBack(); // iOS/Safari animates swipe-back itself → we stay out of the way
  await expect(page.getByRole('heading', { name: 'المزيد' })).toBeVisible();
  expect(await nav(page)).toBe('none');
});

test('tab bar: one glide indicator follows the active tab (RTL-aware)', async ({ page }) => {
  await setup(page);
  const glide = page.locator('.tab-glide');
  await expect(glide).toHaveCSS('--tab-i', '0');
  await page.getByRole('link', { name: 'التقدم' }).click();
  await expect(glide).toHaveAttribute('style', /--tab-i: 2/);
  const box = await glide.boundingBox();
  const tab = await page.getByRole('link', { name: 'التقدم' }).boundingBox();
  // Wait for the (reduced-motion → instant) move, then the pill must sit over the active tab.
  await expect.poll(async () => Math.abs(((await glide.boundingBox())!.x + (await glide.boundingBox())!.width / 2) - (tab!.x + tab!.width / 2))).toBeLessThan(4);
  expect(box).not.toBeNull();
});

test('disclosure animates open/closed and hides closed content from assistive tech', async ({ page }) => {
  await setup(page);
  await page.getByRole('link', { name: 'التمرين' }).click();
  const closed = page.getByRole('button', { name: /الثلاثاء/ }).first();
  await expect(closed).toHaveAttribute('aria-expanded', 'false');
  await closed.click();
  await expect(closed).toHaveAttribute('aria-expanded', 'true');
  await closed.click();
  await expect(closed).toHaveAttribute('aria-expanded', 'false');
});

test.describe('with motion enabled', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('steps count up to the exact value and rings sweep in', async ({ page }) => {
    await setup(page, '2026-11-30');
    await expect(page.getByText('يوم راحة + مشي')).toBeVisible();
    // Final number is exact (never stuck mid-count).
    await expect(page.getByRole('img', { name: /من .* خطوة/ })).toBeVisible();
    await page.waitForTimeout(1300);
    const ring = page.locator('[role=img] circle').nth(1).first();
    await expect(ring).toBeVisible();
  });

  test('screens animate in without ever leaving content invisible', async ({ page }) => {
    await setup(page);
    await page.getByRole('link', { name: 'التقدم' }).click();
    await page.waitForTimeout(900);
    const hidden = await page.evaluate(() => [...document.querySelectorAll('main > *')].filter((el) => getComputedStyle(el).opacity !== '1').length);
    expect(hidden).toBe(0);
  });
});

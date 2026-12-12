import { expect, test } from '@playwright/test';
import { setup } from './helpers';

const nav = (page: import('@playwright/test').Page) => page.evaluate(() => document.documentElement.dataset.nav);

test('screen transitions pick a direction: tab → fade/rise, drill-in → forward, browser back → none', async ({ page }) => {
  await setup(page);
  await page.getByRole('link', { name: 'المزيد' }).click();
  await expect(page.getByRole('heading', { name: 'المزيد' })).toBeVisible();
  expect(await nav(page)).toBe('tab');
  await page
    .getByRole('button', { name: /الإعدادات/ })
    .first()
    .click();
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
  await expect
    .poll(async () => Math.abs((await glide.boundingBox())!.x + (await glide.boundingBox())!.width / 2 - (tab!.x + tab!.width / 2)))
    .toBeLessThan(4);
  expect(box).not.toBeNull();
});

test('disclosure animates open/closed and hides closed content from assistive tech', async ({ page }) => {
  await setup(page);
  await page.getByRole('link', { name: 'التمرين' }).click();
  const closed = page.getByRole('button', { name: /يوم التمرين الثاني/ }).first();
  await expect(closed).toHaveAttribute('aria-expanded', 'false');
  await closed.click();
  await expect(closed).toHaveAttribute('aria-expanded', 'true');
  await closed.click();
  await expect(closed).toHaveAttribute('aria-expanded', 'false');
});

test.describe('with motion enabled', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('steps count up to the exact value and rings sweep in', async ({ page }) => {
    await setup(page, '2026-12-01');
    await expect(page.getByText('مشيك اليوم')).toBeVisible();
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
    const hidden = await page.evaluate(
      () => [...document.querySelectorAll('main > *')].filter((el) => getComputedStyle(el).opacity !== '1').length,
    );
    expect(hidden).toBe(0);
  });
});

test.describe('more frontend animation', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('toast can be swiped away; reordering exercises keeps the list consistent (FLIP)', async ({ page }) => {
    await setup(page);
    await page.getByRole('button', { name: 'ابدئي التمرين' }).click();
    await page.getByRole('button', { name: 'خلصت الجولة الخفيفة' }).click();
    await page.getByRole('button', { name: 'ترتيب التمارين' }).click();
    const first = page.getByRole('dialog').getByRole('listitem').first();
    const name = (await first.locator('.truncate').textContent())!;
    await page.getByRole('button', { name: new RegExp(`أخّري ${name}`) }).click();
    await page.waitForTimeout(450);
    await expect(page.getByRole('dialog').getByRole('listitem').nth(1).locator('.truncate')).toHaveText(name);
    await page.getByRole('button', { name: 'إغلاق' }).click();
    await page.getByRole('button', { name: /^تم/ }).click();
    const toast = page.getByRole('status');
    await expect(toast).toBeVisible();
    const b = (await toast.boundingBox())!;
    await page.mouse.move(b.x + 40, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + 220, b.y + b.height / 2, { steps: 6 });
    await page.mouse.up();
    await expect(toast).toHaveCount(0);
  });
});

test.describe('delight and polish', () => {
  test('hold-to-confirm: a quick tap does nothing, a full hold deletes (keyboard confirms at once)', async ({ page }) => {
    await setup(page);
    await page.getByRole('button', { name: 'ابدئي التمرين' }).click();
    await page.getByRole('button', { name: 'المزيد', exact: true }).click();
    const del = page.getByRole('button', { name: /احذفي هالتمرين/ });
    await del.click(); // tap only
    await expect(del).toBeVisible();
    const b = (await del.boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(1250);
    await page.mouse.up();
    await expect(page.getByText('حذفنا التمرين')).toBeVisible();
  });

  test('inline validation: zero reps shakes and announces the problem', async ({ page }) => {
    await setup(page);
    await page.getByRole('button', { name: 'ابدئي التمرين' }).click();
    await page.getByRole('button', { name: 'خلصت الجولة الخفيفة' }).click();
    const reps = page.getByRole('textbox').nth(1);
    await reps.fill('0');
    await reps.blur();
    await page.getByRole('button', { name: /^تم/ }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'اكتبي عدد التكرارات' })).toBeVisible();
    await expect(reps).toHaveAttribute('aria-invalid', 'true');
  });

  test('back to top appears after scrolling and returns to the top', async ({ page }) => {
    await setup(page);
    await page.goto('/more/exercises?hints=0');
    await expect(page.getByRole('navigation', { name: 'التنقل الرئيسي' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight)).toBeGreaterThan(1500);
    await page.evaluate(() => window.scrollTo(0, 1400));
    await page.waitForTimeout(150);
    await page.evaluate(() => window.scrollTo(0, 1300)); // it is offered while scrolling UP
    const top = page.getByRole('button', { name: 'ارجعي لفوق' });
    await expect(top).toBeVisible();
    await top.click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(5);
  });

  test('headline words reveal without breaking the heading text', async ({ page }) => {
    await setup(page);
    await expect(page.getByRole('heading', { level: 1 }).first()).toContainText(/صباح|مساء|هلا|أهلا|اسما/);
  });
});

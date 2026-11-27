import { expect, type Page } from '@playwright/test';

/**
 * Fresh install with program start Sunday 29 Nov 2026; "today" = `date`
 * (default: the start day, program week 1). Onboarding is skipped after the date step.
 */
export async function setup(page: Page, date = '2026-11-29', startDate = '2026-11-29') {
  await page.goto(`/?date=${date}`);
  await page.getByRole('button', { name: 'يلا نبدأ' }).click();
  await page.getByLabel('تاريخ البداية').fill(startDate);
  await page.getByRole('button', { name: 'تخطي' }).click();
  // The tab bar only renders once the "onboarded" flag is stored.
  await expect(page.getByRole('navigation', { name: 'التنقل الرئيسي' })).toBeVisible();
}

export async function startWorkout(page: Page) {
  await page.getByRole('button', { name: 'ابدئي التمرين' }).click();
  await expect(page.getByText(/تمرين 1 من 5/)).toBeVisible();
}

export async function passLearn(page: Page) {
  await page.getByRole('button', { name: 'خلصت الجولة الخفيفة' }).click();
}

export async function logSet(page: Page) {
  await page.getByRole('button', { name: /^تم/ }).click();
  await expect(page.getByRole('dialog', { name: 'وقت الراحة' }).or(page.getByRole('heading', { name: 'أحسنتي!' }))).toBeVisible();
}

export async function skipRest(page: Page) {
  await page.getByRole('button', { name: /تخطي الراحة|يلا نكمل/ }).click();
}

/** No horizontal overflow (layout check). */
export async function expectNoOverflow(page: Page) {
  const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  expect(sw).toBeLessThanOrEqual(iw + 1);
}

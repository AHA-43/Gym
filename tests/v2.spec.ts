import { expect, test } from '@playwright/test';
import { expectNoOverflow, setup } from './helpers';

test('library: search filters exercises, empty state is kind', async ({ page }) => {
  await setup(page, '2026-12-14');
  await page.goto('/more/exercises?date=2026-12-14');
  await page.getByRole('searchbox', { name: 'بحث في التمارين' }).fill('هيب');
  const res = page.getByTestId('library-results');
  await expect(res.locator('li').first()).toBeVisible();
  await page.getByRole('searchbox', { name: 'بحث في التمارين' }).fill('zzzzqq');
  await expect(page.getByText('ما لقينا تمرين بهالاسم.')).toBeVisible();
  await expectNoOverflow(page);
});

test('backup center: storage note, encrypted export asks for a password and downloads', async ({ page }) => {
  await setup(page, '2026-12-14');
  await page.goto('/more/settings?date=2026-12-14');
  await expect(page.getByTestId('storage-health')).toBeVisible();
  await page.getByRole('button', { name: /نسخة مشفّرة بكلمة سر/ }).click();
  const pw = page.getByLabel('كلمة السر');
  await pw.fill('123');
  await page.getByRole('button', { name: 'نزّلي الملف المشفّر' }).click();
  await expect(page.getByRole('alert').filter({ hasText: '6 أحرف' })).toBeVisible();
  await pw.fill('secret12');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'نزّلي الملف المشفّر' }).click()]);
  expect(dl.suggestedFilename()).toMatch(/\.enc\.json$/);
  await expect(page.getByText(/آخر نسخة:/)).toBeVisible();
});

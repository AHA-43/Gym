import { expect, test } from '@playwright/test';
import { logSet, passLearn, setup, skipRest, startWorkout } from './helpers';

test('first run: onboarding in ≤ 4 screens, RTL Arabic, privacy sentence', async ({ page }) => {
  await page.goto('/?date=2026-11-27');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await page.getByRole('button', { name: 'يلا نبدأ' }).click();
  await expect(page.getByLabel('تاريخ البداية')).toHaveValue('2026-11-29'); // next Sunday
  await page.getByRole('button', { name: 'التالي' }).click();
  await expect(page.getByText('حطيه على الشاشة الرئيسية')).toBeVisible();
  await page.getByRole('button', { name: 'التالي' }).click();
  await expect(page.getByText('كل اللي تسجلينه يبقى في جوالك')).toBeVisible();
  await page.getByRole('button', { name: 'تمام، يلا!' }).click();
  await expect(page.getByText('البرنامج يبدأ بعد 2 أيام')).toBeVisible();
});

test('today detects day, week and phase; starting the workout takes 1 tap', async ({ page }) => {
  await setup(page, '2026-12-13'); // Sunday of week 3
  await expect(page.getByText('الأسبوع 3 من 12 — التأسيس')).toBeVisible();
  await expect(page.getByLabel(/الأحد: يوم الأرداف والظهر، اليوم/)).toBeVisible();
  await expect(page.getByText('رحلتك')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'يوم الأرداف والظهر' })).toBeVisible();
  await page.getByRole('button', { name: 'ابدئي التمرين' }).click(); // tap 1
  await expect(page.getByRole('heading', { name: 'جهاز الهيب ثرست' })).toBeVisible();
  await expect(page.getByText('تمرين 1 من 5')).toBeVisible();
});

test('logging a set is one tap, auto-saved, rest timer starts, effort is optional', async ({ page }) => {
  await setup(page);
  await startWorkout(page);
  await passLearn(page);
  await logSet(page); // the one tap
  await expect(page.getByRole('dialog', { name: 'وقت الراحة' })).toBeVisible();
  await expect(page.getByText('انحفظت الجولة')).toBeVisible();
  await page.getByRole('button', { name: 'أقدر 1–2 زيادة' }).click();
  await expect(page.getByRole('button', { name: 'أقدر 1–2 زيادة' })).toHaveAttribute('aria-pressed', 'true');
  await skipRest(page);
  await expect(page.getByText(/جولة 1:/)).toBeVisible();
  // undo
  await logSet(page);
  await page.getByRole('button', { name: 'تراجعي' }).click();
  await expect(page.getByText(/جولة 2:/)).toHaveCount(0);
});

test('session is resumable after closing the app', async ({ page }) => {
  await setup(page);
  await startWorkout(page);
  await passLearn(page);
  await logSet(page);
  await expect(page.getByText('انحفظت الجولة')).toBeVisible();
  await page.reload();
  await page.goto('/');
  await page.getByRole('button', { name: 'نكمل من وين وقفتي؟' }).click();
  await expect(page.getByRole('dialog', { name: 'وقت الراحة' })).toBeVisible();
  await skipRest(page);
  await expect(page.getByText(/جولة 1:/)).toBeVisible();
});

test('busy machine: swap to the alternative, or do the next one first', async ({ page }) => {
  await setup(page);
  await startWorkout(page);
  await page.getByRole('button', { name: 'مشغول؟' }).click();
  await page.getByRole('button', { name: /البديل: دفع الأرجل بقدمين عالية/ }).click();
  await expect(page.getByRole('heading', { name: 'دفع الأرجل بقدمين عالية' })).toBeVisible();
  await page.getByRole('button', { name: 'مشغول؟' }).click();
  await page.getByRole('button', { name: /سوّي اللي بعده/ }).click();
  await expect(page.getByRole('heading', { name: 'جهاز ثني الأرجل' })).toBeVisible();
  await page.getByRole('button', { name: 'ترتيب التمارين' }).click();
  await expect(page.getByRole('dialog').getByText('بعدين')).toBeVisible();
});

test('pain: stops the exercise, shows stop-signs, skip moves on', async ({ page }) => {
  await setup(page);
  await startWorkout(page);
  await page.getByRole('button', { name: 'أحس بألم' }).click();
  await expect(page.getByText('دوخة')).toBeVisible();
  await expect(page.getByText('ضيق تنفس غير طبيعي')).toBeVisible();
  await page.getByRole('button', { name: /تخطي هالتمرين/ }).click();
  await expect(page.getByRole('heading', { name: 'جهاز ثني الأرجل' })).toBeVisible();
});

test('light day removes one set per exercise', async ({ page }) => {
  await setup(page, '2027-01-03'); // week 6: 3 sets
  await startWorkout(page);
  await expect(page.getByRole('img', { name: /من 3/ })).toBeVisible();
  await page.getByRole('button', { name: 'المزيد' }).click();
  await page.getByRole('switch', { name: /يوم خفيف/ }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('img', { name: /من 2/ })).toBeVisible();
});

test('finish: summary, then cardio, stretch, back to today', async ({ page }) => {
  await setup(page);
  await startWorkout(page);
  await passLearn(page);
  await logSet(page);
  await skipRest(page);
  await page.getByRole('button', { name: 'المزيد' }).click();
  await page.getByRole('button', { name: /أنهي تمرين اليوم/ }).click();
  await expect(page.getByRole('heading', { name: 'أحسنتي!' })).toBeVisible();
  await page.getByRole('button', { name: 'رجوع لليوم' }).click();
  await expect(page.getByText('أحسنتي! خلصتي تمرين اليوم')).toBeVisible();
});

test('full cardio path after the last exercise', async ({ page }) => {
  await setup(page);
  await startWorkout(page);
  // skip 4 exercises, do the last one
  for (let i = 0; i < 4; i++) {
    await page.getByRole('button', { name: 'المزيد' }).click();
    await page.getByRole('button', { name: 'تخطي هالتمرين' }).click();
  }
  await passLearn(page);
  await logSet(page);
  await skipRest(page);
  await logSet(page);
  await expect(page.getByRole('heading', { name: 'أحسنتي!' })).toBeVisible();
  await page.getByRole('button', { name: /يلا الكارديو/ }).click();
  await expect(page.getByRole('heading', { name: 'كارديو بعد التمرين' })).toBeVisible();
  await page.getByRole('button', { name: 'خلصت الكارديو' }).click();
  await page.getByRole('button', { name: 'خلصت التمدد' }).click();
  await expect(page.getByText('أحسنتي! خلصتي تمرين اليوم')).toBeVisible();
});

test('rest day shows steps goal; Saturday shows the cardio plan', async ({ page }) => {
  await setup(page, '2026-11-30');
  await expect(page.getByText('يوم راحة + مشي')).toBeVisible();
  await expect(page.getByText('فاتك تمرين الأحد؟')).toBeVisible();
  await page.goto('/?date=2026-12-05');
  await expect(page.getByRole('button', { name: 'ابدئي الكارديو' })).toBeVisible();
});

test('add a body measurement; InBody baseline is marked approximate', async ({ page }) => {
  await setup(page);
  await page.getByRole('link', { name: 'التقدم' }).click();
  await page.getByRole('radio', { name: 'الجسم' }).click();
  await expect(page.getByText('تقريبي — الطول كان خطأ')).toBeVisible();
  await page.getByRole('button', { name: 'أضيفي قياس' }).click();
  await page.getByRole('button', { name: 'الخصر (عند السرة): أقل' }).click();
  await page.getByRole('button', { name: 'احفظي' }).click();
  await expect(page.getByText('79.5').first()).toBeVisible();
});

test('habits: daily checklist with gentle weekly view', async ({ page }) => {
  await setup(page);
  await page.getByRole('link', { name: 'العادات' }).click();
  await page.getByRole('checkbox', { name: 'موية 2 لتر' }).click();
  await expect(page.getByRole('checkbox', { name: 'موية 2 لتر' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByText('فاتك يوم؟ عادي، نكمل اليوم.')).toBeVisible();
});

test('backup export produces a valid file', async ({ page }) => {
  await setup(page);
  await page.goto('/more/settings');
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: /نسخة احتياطية/ }).click();
  const file = await dl;
  expect(file.suggestedFilename()).toMatch(/^khotati-backup-.*\.json$/);
});

test('motivation: personal greeting, summary celebration and first achievement', async ({ page }) => {
  await page.goto('/?date=2026-11-29');
  await page.getByLabel(/وش نسميك/).fill('أسماء');
  await page.getByRole('button', { name: 'يلا نبدأ' }).click();
  await page.getByRole('button', { name: 'تخطي' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /يا أسماء/ })).toBeVisible();
  await page.getByRole('button', { name: 'ابدئي التمرين' }).click();
  await page.getByRole('button', { name: 'خلصت الجولة الخفيفة' }).click();
  await page.getByRole('button', { name: /^تم/ }).click();
  await page.getByRole('button', { name: /تخطي الراحة/ }).click();
  await page.getByRole('button', { name: 'المزيد' }).click();
  await page.getByRole('button', { name: /أنهي تمرين اليوم/ }).click();
  await expect(page.getByText('مجموع اللي رفعتيه اليوم')).toBeVisible();
  await expect(page.getByText('إنجاز جديد! 🎉')).toBeVisible();
  await expect(page.getByText('أول خطوة').first()).toBeVisible();
  await page.goto('/progress?tab=badges');
  await expect(page.getByText('حققتيها 🎉')).toBeVisible();
});

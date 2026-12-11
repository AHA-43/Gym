import { expect, test } from '@playwright/test';
import { logSet, passLearn, setup, skipRest, startWorkout } from './helpers';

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
  await page.locator('[data-rec]').first().locator('button:not([aria-expanded])').first().click();
  await expect(page.getByRole('status').filter({ hasText: 'تجربة' })).toBeVisible();
});

test('nutrition card exists on habits with goal control', async ({ page }) => {
  await setup(page, '2026-12-14');
  await page.goto('/habits?date=2026-12-14');
  await expect(page.getByText('تنشيف').first()).toBeVisible();
});

test('smart lab: 6 simulated weeks show every predictive discovery with numbers', async ({ page }) => {
  await setup(page, '2026-12-14');
  await page.goto('/more/smart-lab?date=2026-12-14');
  await page
    .getByRole('radio', { name: '٦ أسابيع كاملة' })
    .or(page.getByRole('button', { name: '٦ أسابيع كاملة' }))
    .first()
    .click();
  await expect(page.locator('[data-rec^="forecast:"]').first()).toBeVisible();
  await expect(page.getByTestId('findings').locator('[data-finding="carbs"]')).toContainText('الكارب');
  await expect(page.locator('[data-sfr="hip-thrust"]')).toHaveAttribute('data-verdict', 'high');
  await expect(page.locator('[data-sfr="leg-press"]')).toHaveAttribute('data-verdict', 'low');
  await expect(page.locator('[data-forecast="chest-press"]')).toBeVisible();
  await expect(page.locator('[data-lab-pivot]')).toContainText('تكرار');
  await expect(page.getByTestId('brief')).toHaveCount(0);
  await page.getByRole('button', { name: 'اكتبي لي بريف الأسبوع' }).click();
  await expect(page.getByTestId('brief')).toContainText('4 من 4');
});

test('what-if simulator answers with a weight and a time to goal', async ({ page }) => {
  await setup(page, '2026-12-14');
  await page.goto('/more/smart-lab?date=2026-12-14');
  await page
    .getByRole('radio', { name: '٦ أسابيع كاملة' })
    .or(page.getByRole('button', { name: '٦ أسابيع كاملة' }))
    .first()
    .click();
  const sim = page.getByTestId('simulator');
  await expect(sim.locator('[data-sim="result"]')).toContainText('كجم');
  const before = await sim.locator('[data-sim="result"]').innerText();
  await sim
    .getByRole('radio', { name: '+200' })
    .or(sim.getByRole('button', { name: '+200' }))
    .first()
    .click();
  expect(await sim.locator('[data-sim="result"]').innerText()).not.toBe(before);
  await sim.getByLabel('وزن هدفك (كجم)').fill('55');
  await expect(sim.locator('[data-sim="goal"]')).toContainText('أسبوع');
});

test('analytics screen explains what it needs when there is no data yet', async ({ page }) => {
  await setup(page, '2026-12-14');
  await page.goto('/more/analytics?date=2026-12-14');
  await expect(page.getByText('ما لقينا نمط واضح بعد')).toBeVisible();
  await expect(page.getByText(/للمحاكاة نحتاج وزنك/)).toBeVisible();
});

test('emergency: she describes a tight situation and gets a temporary session', async ({ page }) => {
  await setup(page, '2026-12-14');
  await page.getByRole('button', { name: /ظرف طارئ/ }).click();
  await page.getByLabel('وصف الظرف الطارئ').fill('مسافرة وفي الفندق بدون أجهزة 30 دقيقة');
  await page.getByRole('button', { name: 'اقترحي لي حصة بديلة' }).click();
  await expect(page.getByTestId('emergency-plan')).toContainText('بدون أجهزة');
  await expect(page.getByTestId('emergency-plan')).toContainText('ما تغيّر جدولك');
});

test('meal from free text: estimated, editable, saved into today’s totals', async ({ page }) => {
  await setup(page, '2026-12-14');
  await page.goto('/habits?date=2026-12-14');
  await page.getByLabel('وصف الوجبة').fill('بيضتين وخبز توست');
  await page.getByRole('button', { name: 'احسبي الوجبة' }).click();
  const res = page.getByTestId('meal-result');
  await expect(res).toContainText('بيض');
  await expect(res).toContainText('تقريبي');
  await res.getByRole('button', { name: 'احفظي الوجبة' }).click();
  await expect(page.getByLabel(/سعراتك اليوم/)).not.toHaveValue('');
});

test('a photo needs the AI switch: without it she is told, nothing is sent', async ({ page }) => {
  const calls: string[] = [];
  await page.route('**/api/ai', (r) => {
    calls.push('x');
    return r.abort();
  });
  await setup(page, '2026-12-14');
  await page.goto('/habits?date=2026-12-14');
  await page
    .locator('input[type=file][capture]')
    .setInputFiles({ name: 'p.jpg', mimeType: 'image/jpeg', buffer: Buffer.from([0xff, 0xd8, 0xff, 0xd9]) });
  await expect(page.getByText(/تحتاج تشغيل الذكاء الاصطناعي/).first()).toBeVisible();
  expect(calls).toHaveLength(0);
});

test('live pivot: first set far below expectation at max effort offers one-tap recalibration', async ({ page }) => {
  await setup(page);
  await startWorkout(page);
  await passLearn(page);
  for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'التكرارات: أقل' }).click();
  await logSet(page);
  await page.getByRole('button', { name: 'أقدر 0 زيادة' }).click();
  await skipRest(page);
  const card = page.locator('[data-pivot]');
  await expect(card).toContainText('أقل بـ');
  await card.getByRole('button', { name: 'تكييف الحصة الآن' }).click();
  await expect(card).toHaveCount(0);
});

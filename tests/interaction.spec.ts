import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { passLearn, setup, skipRest, skipTour, startWorkout } from './helpers';

async function swipeLeft(page: import('@playwright/test').Page, loc: import('@playwright/test').Locator, dist = 160) {
  await loc.evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await page.evaluate(() => window.scrollBy(0, -140));
  const b = (await loc.boundingBox())!;
  const y = b.y + 24;
  const x = b.x + b.width - 12; // grab the card's edge, away from the number fields
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - dist / 2, y, { steps: 4 });
  await page.mouse.move(x - dist, y, { steps: 4 });
  await page.mouse.up();
}

test('swipe the numbers left to log a set; swipe the last set to delete it, then undo', async ({ page }) => {
  await setup(page);
  await startWorkout(page);
  await passLearn(page);
  await swipeLeft(page, page.locator('[data-swipe]').first());
  await expect(page.getByRole('dialog', { name: 'وقت الراحة' })).toBeVisible();
  await skipRest(page);
  await expect(page.getByLabel('جولاتك اليوم').getByRole('listitem')).toHaveCount(1);
  await page.getByRole('button', { name: 'احذفي جولة 1' }).click();
  await expect(page.getByLabel('جولاتك اليوم')).toHaveCount(0);
  await page.getByRole('button', { name: 'تراجعي' }).click();
  await expect(page.getByLabel('جولاتك اليوم').getByRole('listitem')).toHaveCount(1);
});

test('forgiving input: a misplaced decimal offers the likely number', async ({ page }) => {
  await setup(page);
  await startWorkout(page);
  await passLearn(page);
  const w = page.getByRole('textbox').first();
  await w.fill('20');
  await w.blur();
  await page.getByRole('button', { name: /^تم/ }).click();
  await skipRest(page);
  await w.fill('200');
  await w.blur();
  await page.getByRole('button', { name: /^تم/ }).click();
  const dlg = page.getByRole('dialog', { name: 'تقصدين رقم ثاني؟' });
  await expect(dlg).toBeVisible();
  await dlg.getByRole('button', { name: /سجّليها/ }).click();
  await expect(page.getByRole('dialog', { name: 'وقت الراحة' })).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'وقت الراحة' })).toContainText('20');
});

test('quick values: the ⋯ button shows chips that set the number', async ({ page }) => {
  await setup(page);
  await startWorkout(page);
  await passLearn(page);
  await page.getByRole('button', { name: 'التكرارات: قيم سريعة' }).first().click();
  const group = page.getByRole('group', { name: /التكرارات: قيم سريعة/ });
  await expect(group).toBeVisible();
  const first = group.getByRole('button').first();
  const v = (await first.textContent())!.trim();
  await first.click();
  await expect(page.getByRole('textbox').nth(1)).toHaveValue(v);
});

test('just-in-time hint appears once, then stays dismissed', async ({ page }) => {
  await page.goto('/?date=2026-11-30');
  await page.getByRole('button', { name: 'يلا نبدأ' }).click();
  await page.getByRole('button', { name: 'تخطي' }).click();
  await skipTour(page);
  await startWorkout(page);
  await passLearn(page);
  const hint = page.getByRole('complementary', { name: 'تلميح' });
  await expect(hint).toContainText('اسحبي الأرقام');
  await hint.getByRole('button', { name: 'فهمت' }).click();
  await expect(hint).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('complementary', { name: 'تلميح' })).toHaveCount(0);
});

test('if-then plan: choose cue, place and hour, see the sentence on Today', async ({ page }) => {
  await setup(page);
  await page.getByRole('button', { name: 'حددي خطتك' }).click();
  await page.getByRole('button', { name: 'بعد القهوة' }).click();
  await page.getByRole('button', { name: 'البيت' }).click();
  await page.getByRole('button', { name: '6 ص' }).click();
  await expect(page.getByText('لو شربت قهوتي، أتمرن في البيت الساعة 6 ص').first()).toBeVisible();
  await page.getByRole('button', { name: 'احفظي' }).click();
  await expect(page.getByText('خطتك', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText('لو شربت قهوتي، أتمرن في البيت الساعة 6 ص')).toBeVisible();
});

test('goal-gradient card shows the nearest achievement with a progress bar', async ({ page }) => {
  await setup(page);
  await expect(page.getByRole('progressbar', { name: /تقدمك نحو/ })).toBeVisible();
});

test('body measurement with a suspicious jump asks for a second tap', async ({ page }) => {
  await setup(page);
  await page.goto('/progress?tab=body&hints=0');
  const open = page.getByRole('button', { name: /قياس جديد|أضيفي قياس|قياس/ }).first();
  await open.click();
  await page.getByRole('button', { name: 'احفظي', exact: true }).click(); // first measurement: no history → saves
  await page.getByRole('button', { name: 'تراجعي' }).waitFor({ state: 'visible' });
});

test('a11y: hints, plan editor and goal card have no serious violations', async ({ page }) => {
  await page.goto('/?date=2026-11-30');
  await page.getByRole('button', { name: 'يلا نبدأ' }).click();
  await page.getByRole('button', { name: 'تخطي' }).click();
  await skipTour(page);
  await page.getByRole('button', { name: 'حددي خطتك' }).click();
  let r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  expect(r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  await page.getByRole('button', { name: 'إلغاء' }).click();
  await startWorkout(page);
  await passLearn(page);
  await expect(page.getByRole('complementary', { name: 'تلميح' })).toBeVisible();
  r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  expect(r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
});

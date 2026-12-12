import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { expectNoOverflow, passLearn, setup, startWorkout } from './helpers';

const PAGES = [
  '/',
  '/train',
  '/progress',
  '/progress?tab=body',
  '/progress?tab=badges',
  '/habits',
  '/more/info/guide',
  '/more/info/bag',
  '/more/info/girls',
  '/more',
  '/more/info/inbody',
  '/more/info/goals',
  '/more/info/nutrition',
  '/more/info/meals',
  '/more/settings',
  '/more/exercises/hip-thrust',
  '/home-workout',
];

test('axe: no serious or critical violations on key screens', async ({ page }) => {
  await setup(page);
  for (const path of PAGES) {
    await page.goto(path);
    await page.waitForTimeout(250);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    const bad = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(bad.map((v) => `${path}: ${v.id} (${v.nodes.length})`)).toEqual([]);
  }
});

test('axe: workout mode and rest timer', async ({ page }) => {
  await setup(page);
  await startWorkout(page);
  let r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
  await passLearn(page);
  await page.getByRole('button', { name: /^تم/ }).click();
  r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
});

test('200% text zoom: no horizontal overflow', async ({ page }) => {
  await setup(page);
  const zoom = () => page.addStyleTag({ content: 'html{font-size:200% !important}' });
  for (const path of PAGES) {
    await page.goto(path);
    await zoom();
    await page.waitForTimeout(150);
    await expectNoOverflow(page);
  }
  await page.goto('/');
  await startWorkout(page);
  await zoom();
  await expectNoOverflow(page);
  await passLearn(page);
  await expectNoOverflow(page);
});

test('tap targets in workout mode are at least 44 px (primary ≥ 56 px)', async ({ page }) => {
  await setup(page);
  await startWorkout(page);
  await passLearn(page);
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('button, a[href], [role="switch"], input')]
      .filter(
        (el) => (el as HTMLElement).offsetParent !== null && !el.classList.contains('sr-only') && el.getAttribute('aria-hidden') !== 'true',
      )
      .map((el) => ({ r: el.getBoundingClientRect(), label: el.getAttribute('aria-label') ?? el.textContent?.trim() ?? '' }))
      .filter(({ r }) => r.width > 0 && (r.height < 44 || r.width < 44))
      .map((x) => `${x.label} ${Math.round(x.r.width)}x${Math.round(x.r.height)}`),
  );
  expect(small).toEqual([]);
  const primary = await page.getByRole('button', { name: /^تم/ }).boundingBox();
  expect(primary!.height).toBeGreaterThanOrEqual(56);
});

test('works offline after first load (service worker)', async ({ page, context }) => {
  await setup(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.goto('/more/info/tips');
  await expect(page.getByText('متى توقفين فورًا').first()).toBeVisible();
  await page.goto('/');
  await startWorkout(page);
  await context.setOffline(false);
});

test('dark mode: axe colour contrast on key screens', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await setup(page);
  for (const path of ['/', '/habits', '/progress', '/progress?tab=badges', '/more', '/more/settings', '/more/info/nutrition']) {
    await page.goto(path);
    await page.waitForTimeout(250);
    const r = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
    expect(r.violations.flatMap((v) => v.nodes.map((n) => `${path}: ${n.target.join(' ')}`))).toEqual([]);
  }
  await page.goto('/');
  await startWorkout(page);
  const r = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(r.violations.flatMap((v) => v.nodes.map((n) => n.target.join(' ')))).toEqual([]);
});

test('home workout run screen: axe, 200% zoom, rest overlay', async ({ page }) => {
  await setup(page);
  await page.goto('/home-workout');
  await page.getByRole('button', { name: /^ابدئي أرداف ورجل/ }).click();
  const axe = async () => {
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    expect(r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
  };
  await axe();
  await page.addStyleTag({ content: 'html{font-size:200% !important}' });
  await expectNoOverflow(page);
  await page.getByRole('button', { name: /^تم — سجّلي/ }).click();
  await axe();
});

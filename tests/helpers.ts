import { expect, type Page } from '@playwright/test';

/**
 * Fresh install; "today" = `date`. The program is a sequence (no fixed weekdays), so a fresh
 * install always starts at the first session of week 1. Onboarding is skipped after the date step.
 */
export async function setup(page: Page, date = '2026-11-30', _startDate?: string) {
  await page.addInitScript(() => sessionStorage.setItem('khotati-boot', '1'));
  await page.goto(`/?date=${date}&hints=0`);
  await page.getByRole('button', { name: 'يلا نبدأ' }).click();
  await page.getByRole('button', { name: 'تخطي' }).click();
  await skipTour(page);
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
  await expect(page.getByRole('dialog', { name: 'وقت الراحة' }).or(page.getByTestId('done-title'))).toBeVisible();
}

export async function skipRest(page: Page) {
  await page.getByRole('button', { name: /تخطي الراحة|يلا نكمل/ }).click();
}

/** No horizontal overflow (layout check). */
export async function expectNoOverflow(page: Page) {
  const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  expect(sw).toBeLessThanOrEqual(iw + 1);
}

/** First-time tour appears once after onboarding. */
export async function skipTour(page: Page) {
  const tour = page.getByRole('dialog', { name: 'جولة سريعة في التطبيق' });
  await tour.getByRole('button', { name: 'تخطي الجولة' }).click();
  // Gone only once "tourSeen" is stored (live query), so later navigations can't race it.
  await expect(tour).toHaveCount(0);
}

/**
 * Pretend she already finished `n` gym sessions (the program counts sessions in order,
 * never weekdays), then reload so Today shows session n + 1.
 */
export async function seedDone(page: Page, n: number) {
  await page.evaluate(async (count) => {
    const open = indexedDB.open('khotati');
    const idb: IDBDatabase = await new Promise((res, rej) => {
      open.onsuccess = () => res(open.result);
      open.onerror = () => rej(open.error);
    });
    const tx = idb.transaction(['sessions'], 'readwrite');
    const ids = ['A', 'B', 'C', 'D'];
    for (let i = 0; i < count; i++) {
      tx.objectStore('sessions').put({
        id: `seed-${i}`,
        date: '2026-11-01',
        dayId: ids[i % 4],
        week: Math.floor(i / 4) + 1,
        startedAt: 1000 + i,
        finishedAt: 2000 + i,
        status: 'done',
        light: false,
        blocks: [],
        blockIndex: 0,
        cursor: 0,
        warmupDone: true,
        manual: true,
      });
    }
    await new Promise((res) => (tx.oncomplete = res));
    idb.close();
  }, n);
  await page.reload();
}

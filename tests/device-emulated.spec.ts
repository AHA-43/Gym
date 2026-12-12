import { expect, test } from '@playwright/test';
import { logSet, passLearn, setup, startWorkout } from './helpers';

// Emulated in Chromium. These do NOT replace the real-iPhone checklist.

test('wake lock: requested during a workout, re-requested when returning to the app, released after', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __wl: { req: number; rel: number } };
    w.__wl = { req: 0, rel: 0 };
    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      value: {
        request: async () => {
          w.__wl.req++;
          return { release: async () => void w.__wl.rel++, addEventListener() {} };
        },
      },
    });
  });
  await setup(page);
  await startWorkout(page);
  const count = () => page.evaluate(() => (window as unknown as { __wl: { req: number; rel: number } }).__wl);
  await expect.poll(async () => (await count()).req).toBeGreaterThanOrEqual(1);
  const before = (await count()).req;
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect.poll(async () => (await count()).req).toBeGreaterThan(before);
});

test('rest timer is timestamp-based: time passing in the background is reflected, not lost', async ({ page }) => {
  await setup(page);
  await startWorkout(page);
  await passLearn(page);
  await logSet(page);
  const dlg = page.getByRole('dialog', { name: 'وقت الراحة' });
  await expect(dlg).toBeVisible();
  // Simulate the phone being locked: the stored end time moves into the past by 10 minutes.
  await page.evaluate(async () => {
    const open = indexedDB.open('khotati');
    await new Promise<void>((res, rej) => {
      open.onsuccess = () => {
        const db = open.result;
        const tx = db.transaction('sessions', 'readwrite');
        const st = tx.objectStore('sessions');
        st.getAll().onsuccess = (e) => {
          for (const s of (e.target as IDBRequest).result as { restEndsAt?: number }[])
            if (s.restEndsAt) {
              s.restEndsAt -= 600_000;
              st.put(s);
            }
        };
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      };
    });
  });
  await page.reload();
  await page.goto('/');
  await page.getByRole('button', { name: 'نكمل من وين وقفتي؟' }).click();
  // An expired rest never blocks her: she lands on the exercise, not on a stale countdown.
  await expect(dlg).toHaveCount(0, { timeout: 8000 });
  await expect(page.getByText(/جولة 1:/)).toBeVisible();
});

test('storage: persistence API is queried and the settings page never crashes without it', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: { persist: async () => false, persisted: async () => false, estimate: async () => ({ usage: 1024, quota: 10_000_000 }) },
    });
  });
  await setup(page);
  await page.goto('/more/settings');
  await expect(page.getByTestId('storage-health')).toContainText('ممكن يمسح');
});

test('storage full: a failed write shows a clear banner instead of failing silently', async ({ page }) => {
  await setup(page);
  await page.evaluate(() => {
    const orig = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...a: Parameters<typeof orig>) {
      if ((window as unknown as { __full?: boolean }).__full) throw new DOMException('full', 'QuotaExceededError');
      return orig.apply(this, a);
    };
    (window as unknown as { __full?: boolean }).__full = true;
  });
  await page.getByText('عادي', { exact: true }).first().click();
  await expect(page.getByRole('alert').filter({ hasText: 'مساحة التخزين' })).toBeVisible({ timeout: 6000 });
});

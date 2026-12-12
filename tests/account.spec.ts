import { expect, test, type Page } from '@playwright/test';
import { setup } from './helpers';

const AUTH = { access_token: 'tok', refresh_token: 'ref', expires_in: 3600, user: { id: 'u-1', email: 'a@b.co' } };

function cloudFile(sessionDate: string) {
  const t = (n: string) => [n];
  void t;
  return {
    app: 'khotati',
    version: 1,
    exportedAt: '2026-12-01T00:00:00Z',
    data: {
      settings: [{ key: 'app', startDate: '2026-11-01', onboarded: true, name: 'اسما', theme: 'auto', showEnglish: true }],
      sessions: [
        {
          id: 's-cloud',
          date: sessionDate,
          dayId: 'A',
          week: 1,
          startedAt: 1,
          finishedAt: 2,
          status: 'done',
          light: false,
          blocks: [],
          blockIndex: 0,
          cursor: 0,
          warmupDone: true,
          manual: true,
        },
      ],
      sets: [],
      machineSettings: [],
      measurements: [],
      inbody: [],
      habits: [],
      pain: [],
      periods: [],
      photos: [],
      homeSessions: [],
    },
  };
}

async function mockAuth(page: Page, opts: { snapshot: unknown | null }) {
  const pushed: string[] = [];
  await page.route('**/auth/v1/signup', (r) =>
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: AUTH.user }) }),
  );
  await page.route('**/auth/v1/token**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(AUTH) }));
  await page.route('**/rest/v1/snapshots**', async (r) => {
    if (r.request().method() === 'GET') {
      const rows = opts.snapshot ? [{ payload: opts.snapshot, updated_at: '2026-12-01T00:00:00.000Z' }] : [];
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rows) });
    }
    pushed.push(r.request().postData() ?? '');
    return r.fulfill({ status: 201, body: '' });
  });
  return pushed;
}

test('account: sign up needs consent, then data is pushed to the database without secrets', async ({ page }) => {
  const pushed = await mockAuth(page, { snapshot: null });
  await setup(page);
  // something worth saving
  await page.getByRole('button', { name: 'رحتي النادي وما سجلتي؟' }).click();
  await page
    .getByRole('dialog', { name: /رحتي النادي/ })
    .getByRole('button', { name: 'إي، سجّليه' })
    .click();
  await expect(page.getByText(/حسبناه/)).toBeVisible(); // saved before we navigate away
  await page.goto('/more/settings');
  const card = page.getByTestId('account-card');
  await card.getByLabel('الإيميل').fill('a@b.co');
  await card.getByLabel(/كلمة السر/).fill('password123');
  const go = card.getByRole('button', { name: 'سوّي الحساب' });
  await expect(go).toBeDisabled();
  await card.getByRole('checkbox').check();
  await go.click();
  await expect(page.getByTestId('sync-status')).toContainText('بياناتك محفوظة في حسابك');
  expect(pushed.length).toBeGreaterThan(0);
  const body = pushed.at(-1)!;
  expect(body).toContain('"user_id":"u-1"');
  expect(body).not.toContain('accessToken');
  expect(body).not.toContain('password123');
  expect(JSON.parse(body).payload.data.sessions).toHaveLength(1);
});

test('account: a reinstalled (empty) app signs in from onboarding and gets its data back, never overwriting the cloud', async ({
  page,
}) => {
  const pushed = await mockAuth(page, { snapshot: cloudFile('2026-11-20') });
  await page.goto('/?date=2026-11-30&hints=0');
  await page.getByRole('button', { name: /عندي حساب/ }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel('الإيميل').fill('a@b.co');
  await dlg.getByLabel(/كلمة السر/).fill('password123');
  await dlg.getByRole('button', { name: 'دخول', exact: true }).click();
  // restored from the cloud copy: onboarding is already done there, so we land on Today with 1 session counted
  await expect(page.getByRole('navigation', { name: 'التنقل الرئيسي' })).toBeVisible();
  const n = await page.evaluate(async () => {
    const open = indexedDB.open('khotati');
    const idb: IDBDatabase = await new Promise((res, rej) => {
      open.onsuccess = () => res(open.result);
      open.onerror = () => rej(open.error);
    });
    return new Promise<number>((res) => {
      const c = idb.transaction('sessions').objectStore('sessions').count();
      c.onsuccess = () => res(c.result);
    });
  });
  expect(n).toBe(1);
  expect(pushed).toHaveLength(0); // an empty phone never pushed over the cloud copy
});

test('account: local data and a different cloud copy → she chooses, nothing is overwritten silently', async ({ page }) => {
  const pushed = await mockAuth(page, { snapshot: cloudFile('2026-11-20') });
  await setup(page);
  await page.getByRole('button', { name: 'رحتي النادي وما سجلتي؟' }).click();
  await page
    .getByRole('dialog', { name: /رحتي النادي/ })
    .getByRole('button', { name: 'إي، سجّليه' })
    .click();
  await expect(page.getByText(/حسبناه/)).toBeVisible(); // saved before we navigate away
  await page.goto('/more/settings');
  const card = page.getByTestId('account-card');
  await card.getByRole('radio', { name: 'دخول' }).click();
  await card.getByLabel('الإيميل').fill('a@b.co');
  await card.getByLabel(/كلمة السر/).fill('password123');
  await card.getByRole('button', { name: 'دخول', exact: true }).click();
  await expect(page.getByTestId('sync-conflict')).toBeVisible();
  expect(pushed).toHaveLength(0);
  await page.getByRole('button', { name: 'ارجعي بيانات حسابي' }).click();
  await expect(page.getByTestId('sync-conflict')).toHaveCount(0);
});

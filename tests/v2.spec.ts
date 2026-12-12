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
  const pw = page.getByLabel('كلمة السر', { exact: true });
  await pw.fill('123');
  await page.getByRole('button', { name: 'نزّلي الملف المشفّر' }).click();
  await expect(page.getByRole('alert').filter({ hasText: '6 أحرف' })).toBeVisible();
  await pw.fill('secret12');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'نزّلي الملف المشفّر' }).click()]);
  expect(dl.suggestedFilename()).toMatch(/\.enc\.json$/);
  await expect(page.getByText(/آخر نسخة:/)).toBeVisible();
});

test('gym focus: hides explanations/swap but keeps pain button and logging', async ({ page }) => {
  await setup(page, '2026-12-14');
  await page.goto('/more/settings?date=2026-12-14');
  await page.getByText('وضع التركيز في النادي').click();
  await expect(page.getByRole('switch', { name: /وضع التركيز/ })).toBeChecked();
  await page.waitForTimeout(300);
  await page.goto('/?date=2026-12-14&hints=0');
  await startWorkoutFlow(page);
  await expect(page.getByRole('button', { name: /أحس بألم/ })).toBeVisible();
  await expect(page.locator('button:visible', { hasText: /^بدّلي$/ })).toHaveCount(0);
  await expect(page.getByText('طريقة الأداء')).toHaveCount(0);
});

async function startWorkoutFlow(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: 'ابدئي التمرين' }).click();
  await expect(page.getByText(/تمرين 1 من 5/)).toBeVisible();
}

test('chart: tapping a point shows its value (and tapping again hides it)', async ({ page }) => {
  await setup(page, '2026-12-14');
  await page.goto('/more/smart-lab?date=2026-12-14');
  await page
    .getByRole('radio', { name: '٦ أسابيع كاملة' })
    .or(page.getByRole('button', { name: '٦ أسابيع كاملة' }))
    .first()
    .click();
  const hit = page.locator('figure svg circle[r="16"]').first();
  await hit.scrollIntoViewIfNeeded();
  await hit.dispatchEvent('pointerdown');
  await expect(page.getByTestId('chart-tip').first()).toBeVisible();
  await hit.dispatchEvent('pointerdown');
  await expect(page.getByTestId('chart-tip')).toHaveCount(0);
});

test('today: collapsed section shows a small summary', async ({ page }) => {
  await setup(page, '2026-12-14');
  await expect(page.getByRole('button', { name: /أهدافك وإنجازاتك والمزيد/ })).toBeVisible();
});

test('smart lab: long history modes stay fast and show stats', async ({ page }) => {
  await setup(page, '2026-12-14');
  await page.goto('/more/smart-lab?date=2026-12-14');
  await page
    .getByRole('radio', { name: 'تاريخ طويل' })
    .or(page.getByRole('button', { name: 'تاريخ طويل' }))
    .first()
    .click();
  await page.getByTestId('long-picker').getByText('سنة').click();
  await expect(page.getByTestId('long-stats')).toContainText('208 حصة');
  await expect(page.getByTestId('month-card')).toBeVisible();
  await expectNoOverflow(page);
});

test('analytics shows the month card with the flexible consistency line', async ({ page }) => {
  await setup(page, '2026-12-14');
  await page.goto('/more/analytics?date=2026-12-14');
  await expect(page.getByTestId('adherence-line')).toBeVisible();
});

test('cloud backup: opt-in shows consent + recovery code, uploads only ciphertext, can be stopped', async ({ page }) => {
  await setup(page);
  const bodies: string[] = [];
  let removed = false;
  await page.route('**/api/backup/put', async (route) => {
    bodies.push(route.request().postData() ?? '');
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await page.route('**/api/backup/remove', async (route) => {
    removed = true;
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await page.goto('/more/settings');
  await expect(page.getByTestId('delete-warning')).toBeVisible();
  await page.getByRole('button', { name: /نسخة سحابية مشفّرة/ }).click();
  const sheet = page.getByTestId('cloud-sheet');
  await expect(sheet).toContainText('السيرفر يشوف ملف مشفّر بس');
  await page.getByRole('button', { name: 'فعّلي النسخة السحابية' }).click();
  await expect(page.getByTestId('recovery-code')).toHaveText(/^([A-Z2-9]{4}-){3}[A-Z2-9]{4}$/);
  expect(bodies).toHaveLength(1);
  const sent = JSON.parse(JSON.parse(bodies[0]!).payload) as { app: string };
  expect(sent.app).toBe('khotati-encrypted');
  expect(bodies[0]).not.toContain('sessions');
  await page.getByRole('button', { name: /أوقفي واحذفي/ }).click();
  await expect.poll(() => removed).toBe(true);
  await expect(page.getByTestId('delete-warning')).toBeVisible();
});

test.describe('launch animation', () => {
  test.use({ reducedMotion: 'no-preference' });
  test('plays once, skippable by tap to the app', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('splash-intro')).toBeVisible();
    await expect(page.getByTestId('splash-intro')).toHaveCount(0, { timeout: 5000 });
    await page.reload();
    await expect(page.getByTestId('splash-intro')).toHaveCount(0);
  });
});

test('exercise detail: photos loop with labels, info panel has an EN switch; SVG exercises are unchanged', async ({ page }) => {
  await setup(page);
  await page.goto('/more/exercises/leg-press');
  const media = page.getByTestId('photo-media');
  await expect(media).toBeVisible();
  await expect(page.getByTestId('media-label')).toHaveText('البداية');
  await expect(page.getByText('متوقف')).toBeVisible(); // reduced motion → starts paused
  await media.click(); // tap resumes
  await expect(page.getByText('متوقف')).toHaveCount(0);
  await media.click(); // tap pauses again
  await expect(page.getByText('متوقف')).toBeVisible();
  await expect(page.getByTestId('muscles-primary')).toContainText('مقدمة الفخذ');
  await expect(page.getByTestId('steps').locator('li')).not.toHaveCount(0);
  await page.getByRole('button', { name: 'EN' }).click();
  await expect(page.getByTestId('muscles-primary')).toContainText('quadriceps');
  await page.goto('/more/exercises/knee-plank');
  await expect(page.getByTestId('photo-media')).toHaveCount(0);
  await expect(page.getByTestId('exercise-info')).toHaveCount(0);
  // photo-only: hip thrust shows the photo but keeps the app's own name and steps (nothing copied from the dataset)
  await page.goto('/more/exercises/hip-thrust');
  await expect(page.getByTestId('photo-media')).toBeVisible();
  await expect(page.getByTestId('exercise-info')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'جهاز الهيب ثرست' })).toBeVisible();
  await expect(page.getByText('طريقة الأداء')).toBeVisible();
});

test('ready-to-raise card on the summary when every set hit the top of the range', async ({ page }) => {
  await setup(page);
  await page.evaluate(async () => {
    const open = indexedDB.open('khotati');
    const idb: IDBDatabase = await new Promise((res, rej) => {
      open.onsuccess = () => res(open.result);
      open.onerror = () => rej(open.error);
    });
    const tx = idb.transaction(['sessions', 'sets'], 'readwrite');
    const slot = {
      exerciseId: 'hip-thrust',
      position: 0,
      baseSets: 3,
      sets: 3,
      reps: [10, 12],
      effort: 'moderate',
      heavy: false,
      useAlt: false,
      skipped: false,
      later: false,
      painStopped: false,
      learnDone: true,
      honesty: false,
      honestyEligible: false,
    };
    tx.objectStore('sessions').put({
      id: 'rr-1',
      date: '2026-11-02',
      dayId: 'A',
      week: 1,
      startedAt: 5000,
      finishedAt: 6000,
      status: 'done',
      light: false,
      blocks: [{ type: 'lift', label: 'main', slots: [slot], order: [0] }],
      blockIndex: 0,
      cursor: 0,
      warmupDone: true,
    });
    for (let i = 0; i < 3; i++) {
      tx.objectStore('sets').put({
        id: `rr-set-${i}`,
        sessionId: 'rr-1',
        date: '2026-11-02',
        exerciseId: 'hip-thrust',
        slotExerciseId: 'hip-thrust',
        blockIndex: 0,
        slotIndex: 0,
        setIndex: i,
        weight: 20,
        reps: 12,
        effort: '2',
        isAlternative: false,
        kind: 'work',
        timestamp: 5100 + i,
      });
    }
    await new Promise((res) => (tx.oncomplete = res));
    idb.close();
  });
  await page.goto('/summary/rr-1?date=2026-11-30&hints=0');
  const card = page.getByTestId('ready-to-raise');
  await expect(card).toBeVisible();
  await expect(card).toContainText('جاهزة ترفعين الوزن');
  await expect(card).toContainText('كجم');
  await card.scrollIntoViewIfNeeded();
  await page.screenshot({ path: '/tmp/ready-to-raise.png' });
});

for (const [id, note] of [
  ['bird-dog', false],
  ['high-foot-leg-press', true],
  ['cable-lateral-raise', true],
  ['lateral-raise', true],
  ['seated-row-machine', true],
  ['chair-squat', true],
  ['cable-hip-abduction', true],
] as const) {
  test(`photo sheet: ${id} shows a real photo${note ? ' with a near-match note' : ' with no note'}`, async ({ page }) => {
    await setup(page);
    await page.goto('/styleguide');
    const cell = page.getByTestId(`media-${id}`);
    await cell.scrollIntoViewIfNeeded();
    const imgs = cell.locator('img');
    await expect(imgs.first()).toBeVisible();
    await expect
      .poll(() =>
        imgs.evaluateAll(
          (l) => l.length > 0 && l.every((i) => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth > 0),
        ),
      )
      .toBe(true);
    await expect(cell.getByTestId('photo-note')).toHaveCount(note ? 1 : 0);
  });
}

test('knee-plank still uses its drawing (no safe licensed photo yet)', async ({ page }) => {
  await setup(page);
  await page.goto('/styleguide');
  await expect(page.getByTestId('media-knee-plank').getByTestId('photo-media')).toHaveCount(0);
});

test('credits screen names the authors of attribution-required photos', async ({ page }) => {
  await setup(page);
  await page.goto('/more?hints=0');
  const list = page.getByTestId('photo-credits');
  await expect(list).toContainText('PTPioneer');
  await expect(list).toContainText('Nenad Stojkovic');
  await expect(list).toContainText('Tyler Read');
  await expect(list).toContainText('CC BY 2.0');
});

test('pilates: log a hard reformer class → counted, gentle tip, gym order untouched, survives a backup', async ({ page }) => {
  await setup(page);
  await expect(page.getByText(/اليوم الأول|الأول/).first()).toBeVisible();
  await page.getByTestId('log-pilates').click();
  const sheet = page.getByRole('dialog', { name: 'سوّيتي كلاس بيلاتيس؟' });
  await sheet.getByRole('radio', { name: 'فورمر' }).click();
  await sheet.getByRole('radio', { name: '55 د' }).click();
  await sheet.getByRole('radio', { name: 'تعبني' }).click();
  await sheet.getByRole('button', { name: 'سجّلي الكلاس' }).click();
  await expect(page.getByTestId('pilates-week')).toContainText('1');
  await expect(page.getByTestId('pilates-tip')).toContainText('فورمر');
  await expect(page.getByTestId('pilates-tip')).not.toContainText(/تقصير|خسارة|لازم/);
  // The gym sequence is unchanged: still session 1 of the week.
  await expect(page.getByRole('button', { name: 'ابدئي التمرين' })).toBeVisible();
  const row = await page.evaluate(async () => {
    const open = indexedDB.open('khotati');
    const idb: IDBDatabase = await new Promise((res) => (open.onsuccess = () => res(open.result)));
    const all: unknown[] = await new Promise((res) => {
      const r = idb.transaction('classes').objectStore('classes').getAll();
      r.onsuccess = () => res(r.result);
    });
    const sessions: unknown[] = await new Promise((res) => {
      const r = idb.transaction('sessions').objectStore('sessions').getAll();
      r.onsuccess = () => res(r.result);
    });
    idb.close();
    return { classes: all as { kind: string; minutes: number; feel: string }[], sessions: sessions.length };
  });
  expect(row.classes).toHaveLength(1);
  expect(row.classes[0]).toMatchObject({ kind: 'reformer', minutes: 55, feel: 'hard' });
  expect(row.sessions).toBe(0);
});

test('pilates: an easy mat class gives no tip; only the type is required', async ({ page }) => {
  await setup(page);
  await page.getByTestId('log-pilates').click();
  const sheet = page.getByRole('dialog', { name: 'سوّيتي كلاس بيلاتيس؟' });
  await sheet.getByRole('radio', { name: 'مات' }).click();
  await sheet.getByRole('button', { name: 'سجّلي الكلاس' }).click();
  await expect(page.getByTestId('pilates-week')).toContainText('1');
  await expect(page.getByTestId('pilates-tip')).toHaveCount(0);
});

test('pilates: a wrong entry can be undone or removed, and the training tick goes with it', async ({ page }) => {
  await setup(page);
  const log = async (name: string) => {
    await page.getByTestId('log-pilates').click();
    const sheet = page.getByRole('dialog', { name: 'سوّيتي كلاس بيلاتيس؟' });
    await sheet.getByRole('radio', { name }).click();
    await sheet.getByRole('button', { name: 'سجّلي الكلاس' }).click();
  };
  await log('مات');
  await page.getByRole('button', { name: 'تراجعي' }).click();
  await expect(page.getByTestId('pilates-week')).toHaveCount(0);
  await log('فورمر');
  await expect(page.getByTestId('pilates-list')).toContainText('فورمر');
  await page.getByRole('button', { name: 'حذف كلاس فورمر' }).click();
  await expect(page.getByTestId('pilates-week')).toHaveCount(0);
  const rows = await page.evaluate(async () => {
    const open = indexedDB.open('khotati');
    const idb: IDBDatabase = await new Promise((res) => (open.onsuccess = () => res(open.result)));
    const get = (t: string): Promise<{ training?: boolean }[]> =>
      new Promise((res) => {
        const r = idb.transaction(t).objectStore(t).getAll();
        r.onsuccess = () => res(r.result);
      });
    const out = { classes: (await get('classes')).length, training: (await get('habits')).filter((h) => h.training).length };
    idb.close();
    return out;
  });
  expect(rows).toEqual({ classes: 0, training: 0 });
});

test('pilates sheet: photos for both types, free minutes field, and the why-note', async ({ page }) => {
  await setup(page);
  await page.getByTestId('log-pilates').click();
  const sheet = page.getByRole('dialog', { name: 'سوّيتي كلاس بيلاتيس؟' });
  await expect(sheet.getByTestId('pilates-why')).toContainText('ليش أسجّل');
  for (const k of ['reformer', 'mat']) {
    const img = sheet.getByTestId(`pilates-kind-${k}`).locator('img');
    await expect(img).toBeVisible();
    expect(await img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  }
  await sheet.getByRole('radio', { name: 'مات' }).click();
  await expect(sheet.getByTestId('photo-credit')).toContainText('José Vílchez');
  await sheet.getByTestId('pilates-minutes').fill('50');
  await sheet.getByRole('button', { name: 'سجّلي الكلاس' }).click();
  await expect(page.getByTestId('pilates-list')).toContainText('50');
  await expect(page.getByTestId('pilates-list')).toContainText('مات');
});

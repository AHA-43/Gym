import { expect, test } from '@playwright/test';
import { logSet, passLearn, seedDone, setup, skipRest, skipTour, startWorkout } from './helpers';

test('first run: onboarding in ≤ 4 screens, RTL Arabic, privacy sentence', async ({ page }) => {
  await page.goto('/?date=2026-11-28');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await page.getByRole('button', { name: 'يلا نبدأ' }).click();
  await expect(page.getByText('ما فيه أيام ثابتة')).toBeVisible(); // a sequence, not weekdays
  await page.getByRole('button', { name: 'التالي' }).click();
  await expect(page.getByText('حطيه على الشاشة الرئيسية')).toBeVisible();
  await page.getByRole('button', { name: 'التالي' }).click();
  await expect(page.getByText('كل اللي تسجلينه يبقى في جوالك')).toBeVisible();
  await page.getByRole('button', { name: 'تمام، يلا!' }).click();
  // First-time guided tour, then Today.
  const tour = page.getByRole('dialog', { name: 'جولة سريعة في التطبيق' });
  await expect(tour.getByRole('heading', { name: 'هلا اسما' })).toBeVisible();
  for (let i = 0; i < 6; i++) await tour.getByRole('button', { name: /وريني|التالي/ }).click();
  await tour.getByRole('button', { name: 'يلا نبدأ! 💪' }).click();
  await expect(tour).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'يوم الأرداف والظهر' })).toBeVisible();
});

test('today detects day, week and phase; starting the workout takes 1 tap', async ({ page }) => {
  await setup(page, '2026-12-14');
  await seedDone(page, 8); // two full weeks done → the first session of week 3, on whatever day she is here
  await expect(page.getByText('الأسبوع 3 من 12 — التأسيس')).toBeVisible();
  await expect(page.getByText('يوم التمرين الأول').first()).toBeVisible();
  await page.getByRole('button', { name: 'أهدافك وإنجازاتك والمزيد' }).click(); // progressive disclosure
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
  await page.getByRole('button', { name: 'بدّلي', exact: true }).click();
  await page.getByRole('button', { name: /البديل: دفع الأرجل بقدمين عالية/ }).click();
  await expect(page.getByRole('heading', { name: 'دفع الأرجل بقدمين عالية' })).toBeVisible();
  await page.getByRole('button', { name: 'بدّلي', exact: true }).click();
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
  await setup(page, '2027-01-04');
  await seedDone(page, 20); // week 6: 3 sets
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
  await expect(page.getByTestId('done-title')).toBeVisible();
  await page.getByRole('button', { name: 'رجوع لليوم' }).click();
  await expect(page.getByTestId('done-today')).toContainText('خلصتي تمرين اليوم');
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
  await expect(page.getByTestId('done-title')).toBeVisible();
  await page.getByRole('button', { name: /يلا الكارديو/ }).click();
  await expect(page.getByRole('heading', { name: 'كارديو بعد التمرين' })).toBeVisible();
  await page.getByRole('button', { name: 'خلصت الكارديو' }).click();
  await page.getByRole('button', { name: 'خلصت التمدد' }).click();
  await expect(page.getByTestId('done-today')).toContainText('خلصتي تمرين اليوم');
});

test('sessions follow the order, not the weekday: any day starts the next one; the fourth is cardio', async ({ page }) => {
  await setup(page, '2026-12-01'); // a Tuesday: still the first session
  await expect(page.getByRole('heading', { name: 'يوم الأرداف والظهر' })).toBeVisible();
  await expect(page.getByText('مشيك اليوم')).toBeVisible();
  await seedDone(page, 3);
  await expect(page.getByRole('button', { name: 'ابدئي الكارديو' })).toBeVisible();
  await seedDone(page, 4); // re-seeding overwrites the same ids; the fifth session is the first of week 2
  await expect(page.getByText('الأسبوع 2 من 12 — التأسيس')).toBeVisible();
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

test('health: energy check-in, water glasses, habits and gentle weekly view', async ({ page }) => {
  await setup(page);
  await page.getByRole('link', { name: 'صحتي' }).click();
  await page.getByRole('radio', { name: /تعبانة/ }).click();
  await expect(page.getByText(/«يوم خفيف» موجود لك/)).toBeVisible();
  await page.getByRole('button', { name: '8 أكواب' }).click();
  await expect(page.getByText('وصلتي 2 لتر! جسمك ممتن 💙')).toBeVisible();
  await page.getByRole('checkbox', { name: 'بروتين كل وجبة' }).click();
  await expect(page.getByRole('checkbox', { name: 'بروتين كل وجبة' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByText('فاتك يوم؟ عادي، نكمل اليوم.')).toBeVisible();
});

test('cycle (opt-in, private): log a period → Today suggests a light day', async ({ page }) => {
  await setup(page);
  await page.getByRole('link', { name: 'صحتي' }).click();
  await page.getByRole('button', { name: 'فعّلي متابعة الدورة' }).click();
  await page.getByRole('button', { name: 'بدأت الدورة اليوم' }).click();
  await expect(page.getByText('أيام الدورة').first()).toBeVisible();
  await page.getByRole('link', { name: 'اليوم' }).click();
  await expect(page.getByRole('button', { name: /ابدئي يوم خفيف/ })).toBeVisible();
  await page.getByRole('button', { name: /ابدئي يوم خفيف/ }).click();
  await expect(page.getByText('يوم خفيف').first()).toBeVisible();
});

test('cycle: log a past start date, see an honest range, and a neutral late note', async ({ page }) => {
  await setup(page);
  await page.getByRole('link', { name: 'صحتي' }).click();
  await page.getByRole('button', { name: 'فعّلي متابعة الدورة' }).click();
  await page.getByText('نسيتي تسجلين؟').click();
  await page.getByLabel('تاريخ أول يوم من الدورة').fill('2026-10-29'); // setup() pins today to 2026-11-30 → 32 days ago;
  await page.getByRole('button', { name: 'سجّلي', exact: true }).click();
  await expect(page.getByText(/الجاية تقريبًا بين/)).toBeVisible();
  const late = page.getByTestId('cycle-late');
  await expect(late).toBeVisible();
  await expect(late).not.toContainText(/تأخرتي|غلط|مشكلة/);
});

test('welcome splash types her name on app open and starts the workout in one tap', async ({ page }) => {
  await setup(page);
  await page.evaluate(() => sessionStorage.removeItem('khotati-welcomed'));
  await page.reload();
  const splash = page.getByRole('dialog', { name: /هلا اسما/ });
  await expect(splash).toBeVisible();
  await expect(splash.getByText('مستعدة لتمرين اليوم؟', { exact: false })).toBeVisible();
  await splash.getByRole('button', { name: /يلا نبدأ/ }).click();
  await expect(page.getByText('تمرين 1 من 5')).toBeVisible();
});

test('in-app guide and gym bag are reachable from More', async ({ page }) => {
  await setup(page);
  await page.getByRole('link', { name: 'المزيد' }).click();
  await page.getByRole('button', { name: /كيف تستخدمين التطبيق/ }).click();
  await expect(page.getByRole('heading', { name: 'كيف تستخدمين التطبيق' })).toBeVisible();
  await page.goto('/more/info/bag');
  await page.getByRole('checkbox', { name: /قارورة موية/ }).click();
  await expect(page.getByRole('checkbox', { name: /قارورة موية/ })).toHaveAttribute('aria-checked', 'true');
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
  await page.goto('/?date=2026-11-30');
  await page.getByLabel(/وش نسميك/).fill('أسماء');
  await page.getByRole('button', { name: 'يلا نبدأ' }).click();
  await page.getByRole('button', { name: 'تخطي' }).click();
  await skipTour(page);
  await expect(page.getByRole('heading', { level: 1, name: /يا أسماء/ })).toBeVisible();
  await page.getByRole('button', { name: 'ابدئي التمرين' }).click();
  await page.getByRole('button', { name: 'خلصت الجولة الخفيفة' }).click();
  await page.getByRole('button', { name: /^تم/ }).click();
  await page.getByRole('button', { name: /تخطي الراحة/ }).click();
  await page.getByRole('button', { name: 'المزيد' }).click();
  await page.getByRole('button', { name: /أنهي تمرين اليوم/ }).click();
  await expect(page.getByText('مجموع اللي رفعتيه اليوم')).toBeVisible();
  // Journey line on top: how far she is and how much is left, plus a varied «يعني …» comparison.
  const journey = page.locator('section').filter({ hasText: 'رحلتك' }).first();
  await expect(journey).toContainText('حصة 1 من 48');
  await expect(journey).toContainText('باقي 47 حصة');
  await expect(page.getByText(/^يعني (تقريبًا وزن|أكثر من وزن|حوالي ضعف وزن)/)).toBeVisible();
  await expect(page.getByText('إنجاز جديد!')).toBeVisible();
  await expect(page.getByText('أول خطوة').first()).toBeVisible();
  await page.goto('/progress?tab=badges');
  await expect(page.getByText('حققتيها')).toBeVisible();
});

test('setup guide: where the seat, shoulders and knees go — in workout and the zoomed illustration', async ({ page }) => {
  await setup(page);
  await startWorkout(page);
  await expect(page.getByText('علامة إنه مضبوط:').first()).toBeVisible();
  await expect(page.getByText(/حافته تحت لوحي الكتف/).first()).toBeVisible();
  await page.getByRole('button', { name: /كبّري رسمة/ }).click();
  await expect(page.getByRole('dialog').getByText('ضبط الجهاز والجلسة')).toBeVisible();
  await page.goto('/more/exercises/pec-deck');
  await expect(page.getByText(/الكتف بمحاذاة محور الجهاز/)).toBeVisible();
});

test('delete a trial workout (with undo) — from workout mode and from the summary', async ({ page }) => {
  await setup(page);
  await startWorkout(page);
  await passLearn(page);
  await logSet(page);
  await skipRest(page);
  await page.getByRole('button', { name: 'المزيد' }).click();
  await page.getByRole('button', { name: /احذفي هالتمرين/ }).press('Enter');
  await expect(page.getByText('حذفنا التمرين')).toBeVisible();
  await expect(page.getByRole('button', { name: /ابدئي التمرين/ })).toBeVisible();
  // Finished workout → delete from the summary
  await startWorkout(page);
  await passLearn(page);
  await logSet(page);
  await skipRest(page);
  await page.getByRole('button', { name: 'المزيد' }).click();
  await page.getByRole('button', { name: /أنهي تمرين اليوم/ }).click();
  await page.getByRole('button', { name: /احذفي هالتمرين/ }).press('Enter');
  await expect(page.getByRole('button', { name: /ابدئي التمرين/ })).toBeVisible();
});

test('daily reminder card: preview with her name, hour picker, dismissable invite on Today', async ({ page }) => {
  await setup(page);
  const card = page.getByText('تذكير يومي بالنادي').first();
  await expect(card).toBeVisible();
  await expect(page.getByLabel('مثال على الإشعار')).toBeVisible();
  await page.getByRole('button', { name: 'لا شكرًا' }).click();
  await expect(page.getByText('تذكير يومي بالنادي')).toHaveCount(0);
  await page.goto('/more/settings');
  await expect(page.getByTestId('reminder-time')).toContainText('6 الصبح ونص');
  await expect(page.getByRole('button', { name: /فعّلي التذكير اليومي/ })).toBeVisible();
});

test('progress photos: add, compare before/after, delete with undo; weekly recap on Saturday', async ({ page }) => {
  await setup(page);
  await page.goto('/progress?tab=body');
  // 1×1 PNG
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  const input = page.locator('input[type="file"][capture="user"]');
  await input.setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByText(/حفظناها في التطبيق/)).toBeVisible();
  await input.setInputFiles({ name: 'b.png', mimeType: 'image/png', buffer: png });
  await page.getByRole('button', { name: 'قارني قبل وبعد' }).click();
  await expect(page.getByText(/أسبوع من الشغل/)).toBeVisible();
  await page.getByRole('button', { name: 'رجوع لكل الصور' }).click();
  await page
    .getByRole('button', { name: /احذفي صورة/ })
    .first()
    .click();
  await expect(page.getByText('حذفنا الصورة')).toBeVisible();
  await page.goto('/?date=2026-12-05');
  await expect(page.getByText('ملخص أسبوعك').first()).toBeVisible();
});

test('weekly challenge, theme switch and favourite in-app video', async ({ page }) => {
  await setup(page);
  await expect(page.getByText('تحدي الأسبوع').first()).toBeVisible();
  await page.goto('/more/settings');
  await page.getByRole('radio', { name: /داكن/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.goto('/');
  await startWorkout(page);
  await page.getByRole('button', { name: 'أضيفي إعدادات الجهاز' }).click();
  await page.getByLabel(/فيديوي المفضل/).fill('https://youtu.be/dQw4w9WgXcQ');
  await page.getByRole('button', { name: 'احفظي', exact: true }).click();
  await page.getByRole('button', { name: 'فيديوي' }).click();
  await expect(page.locator('iframe[src*="youtube-nocookie.com/embed/dQw4w9WgXcQ"]')).toHaveCount(1);
});

test('InBody trend appears after a second scan', async ({ page }) => {
  await setup(page);
  await page.getByRole('link', { name: 'التقدم' }).click();
  await page.getByRole('radio', { name: 'الجسم' }).click();
  await expect(page.getByRole('radio', { name: 'الدهون %' })).toHaveCount(0);
  await page.getByRole('button', { name: 'أضيفي فحص جديد' }).click();
  await page.getByRole('button', { name: 'احفظي', exact: true }).click();
  await expect(page.getByRole('radio', { name: 'الدهون %' })).toBeVisible();
  await page.getByRole('radio', { name: 'العضل كجم' }).click();
  await expect(page.getByText('من البداية').first()).toBeVisible();
});

test('vacation mode: pauses the program, then resumes where she stopped', async ({ page }) => {
  await setup(page, '2026-12-11');
  await seedDone(page, 5);
  await page.goto('/more/settings?date=2026-12-11');
  await page.getByRole('switch', { name: /وضع الإجازة/ }).click();
  await expect(page.getByRole('switch', { name: /وضع الإجازة/ })).toHaveAttribute('aria-checked', 'true');
  await page.goto('/?date=2026-12-11');
  await expect(page.getByRole('heading', { name: 'وضع الإجازة' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'ابدئي التمرين' })).toHaveCount(0);
  // Back a week later: still the same place in the sequence (week 2, second session).
  await page.goto('/?date=2026-12-18');
  await page.getByRole('button', { name: 'رجعت، يلا نكمل' }).click();
  await expect(page.getByRole('heading', { name: 'وضع الإجازة' })).toHaveCount(0);
  await expect(page.getByText('الأسبوع 2 من 12 — التأسيس')).toBeVisible();
});

test('home workout: pick, log sets with rest, finish, habit is ticked', async ({ page }) => {
  await setup(page);
  await page.getByRole('button', { name: /ما تقدرين تروحين النادي/ }).click();
  await expect(page.getByRole('heading', { name: 'تمرين البيت' })).toBeVisible();
  await expect(page.getByText(/يناسب/).first()).toBeVisible();
  await page.getByRole('button', { name: /^ابدئي أرداف ورجل/ }).click();
  await expect(page.getByRole('heading', { name: 'جسر الأرداف' })).toBeVisible();
  // 5 exercises × 2 sets in phase 1.
  for (let i = 0; i < 10; i++) {
    await page.getByRole('button', { name: /^تم — سجّلي/ }).click();
    const done = page.getByTestId('done-title');
    if (i < 9) {
      await page.getByRole('button', { name: 'يلا', exact: true }).click();
    } else {
      await expect(done).toBeVisible();
    }
  }
  await expect(page.getByText(/خلصتي تمرين البيت/)).toBeVisible();
  await page.getByRole('button', { name: 'تمام' }).click();
  await expect(page.getByText('خلصتي تمرين البيت اليوم')).toBeVisible();
  await page.getByRole('link', { name: 'صحتي' }).click();
  await expect(page.getByRole('checkbox', { name: /تمرين \/ كارديو/ })).toBeChecked();
});

test('home workout: hold timer, resume after leaving, light day', async ({ page }) => {
  await setup(page);
  await page.goto('/home-workout?date=2026-11-30');
  await page.getByRole('switch', { name: /يوم خفيف/ }).click();
  await page.getByRole('button', { name: /^ابدئي علوي وبطن/ }).click();
  await expect(page.getByRole('heading', { name: 'ضغط مائل على الكرسي' })).toBeVisible();
  // Light day: only 1 set per exercise.
  await expect(page.getByText(/الجولة 1 من 1/)).toBeVisible();
  await page.getByRole('button', { name: /^تم — سجّلي/ }).click();
  await page.getByRole('button', { name: 'يلا', exact: true }).click();
  // Leave, then come back: we resume on the second exercise.
  await page.getByRole('button', { name: /خروج/ }).click();
  await page.goto('/home-workout?date=2026-11-30');
  await expect(page.getByRole('heading', { name: 'الطائر والكلب' })).toBeVisible();
  for (const name of ['الطائر والكلب', 'الحشرة الميتة', 'سوبرمان']) {
    await expect(page.getByRole('heading', { name })).toBeVisible();
    await page.getByRole('button', { name: /^تم — سجّلي/ }).click();
    await page.getByRole('button', { name: 'يلا', exact: true }).click();
  }
  await expect(page.getByRole('heading', { name: 'بلانك على الركبتين' })).toBeVisible();
  await page.getByRole('button', { name: /ابدئي المؤقت/ }).click();
  await page.getByRole('button', { name: /وقفت/ }).click();
  await expect(page.getByTestId('done-title')).toBeVisible();
});

test('swap: any exercise offers 2+ alternatives, from the header chip or the bottom bar', async ({ page }) => {
  await setup(page, '2026-12-02');
  await seedDone(page, 1); // the second session: the upper body day
  await startWorkout(page);
  await page.getByRole('button', { name: 'ترتيب التمارين' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^جهاز الرفرفة الجانبي/ })
    .click();
  await expect(page.getByRole('heading', { name: 'جهاز الرفرفة الجانبي' })).toBeVisible();
  await page.getByRole('button', { name: 'بدّلي التمرين' }).click();
  const sheet = page.getByRole('dialog', { name: 'بدّلي التمرين' });
  await expect(sheet.getByRole('button', { name: /البديل: رفرفة جانبي بالكيبل/ })).toBeVisible();
  await sheet.getByRole('button', { name: /البديل: جهاز الأكتاف الخلفية/ }).click();
  await expect(page.getByRole('heading', { name: 'جهاز الأكتاف الخلفية' })).toBeVisible();
  // while on an alternative: back to the main + the other options
  await page.getByRole('button', { name: 'بدّلي', exact: true }).click();
  const again = page.getByRole('dialog', { name: 'بدّلي التمرين' });
  await expect(again.getByRole('button', { name: /رجعي لـ جهاز الرفرفة الجانبي/ })).toBeVisible();
  await expect(again.getByRole('button', { name: /بديل ثاني: رفرفة جانبي بالكيبل/ })).toBeVisible();
  await again.getByRole('button', { name: /رجعي لـ جهاز الرفرفة الجانبي/ }).click();
  await expect(page.getByRole('heading', { name: 'جهاز الرفرفة الجانبي' })).toBeVisible();
});

test('«رحتي النادي وما سجلتي؟» counts as the next session in order, and can be undone', async ({ page }) => {
  await setup(page, '2026-12-02');
  const strip = page.getByRole('list', { name: 'تمارين الأسبوع' });
  await expect(strip.getByRole('listitem')).toHaveCount(4);
  await expect(strip.getByRole('listitem').first()).toHaveAccessibleName(/الأول، الجاي/);
  await page.getByRole('button', { name: 'رحتي النادي وما سجلتي؟' }).click();
  const sheet = page.getByRole('dialog', { name: /رحتي النادي/ });
  await expect(sheet).toContainText('يوم التمرين الأول');
  await sheet.getByRole('button', { name: 'إي، سجّليه' }).click();
  await expect(strip.getByRole('listitem').first()).toHaveAccessibleName(/الأول، تم/);
  await expect(strip.getByRole('listitem').nth(1)).toHaveAccessibleName(/الثاني، الجاي/);
  await expect(page.getByRole('heading', { name: 'يوم الجزء العلوي' })).toBeVisible();
  await page.getByRole('button', { name: 'تراجعي' }).click();
  await expect(strip.getByRole('listitem').first()).toHaveAccessibleName(/الأول، الجاي/);
});

test('catch-up: count 3 sessions at once after losing data, and a backup nudge appears', async ({ page }) => {
  await setup(page, '2026-12-02');
  await page.getByRole('button', { name: 'رحتي النادي وما سجلتي؟' }).click();
  const sheet = page.getByRole('dialog', { name: /رحتي النادي/ });
  await sheet.getByRole('radio', { name: '3' }).click();
  await sheet.getByRole('button', { name: 'إي، سجّلي 3 تمارين' }).click();
  const strip = page.getByRole('list', { name: 'تمارين الأسبوع' });
  await expect(strip.getByRole('listitem').nth(2)).toHaveAccessibleName(/الثالث، تم/);
  await expect(strip.getByRole('listitem').nth(3)).toHaveAccessibleName(/الرابع، الجاي/);
  await expect(page.getByTestId('backup-nudge')).toBeVisible();
  await page.getByRole('button', { name: 'ذكّريني بعد أسبوع' }).click();
  await expect(page.getByTestId('backup-nudge')).toHaveCount(0);
});

test('a really strong record shows «عندك هدية مني»; a normal one does not', async ({ page }) => {
  async function seedEarlier(weight: number) {
    await page.evaluate(async (w) => {
      const open = indexedDB.open('khotati');
      const idb: IDBDatabase = await new Promise((res, rej) => {
        open.onsuccess = () => res(open.result);
        open.onerror = () => rej(open.error);
      });
      const tx = idb.transaction(['sessions', 'sets'], 'readwrite');
      tx.objectStore('sessions').put({
        id: 'old',
        date: '2026-11-30',
        dayId: 'A',
        week: 1,
        startedAt: 1000,
        finishedAt: 2000,
        status: 'done',
        light: false,
        blocks: [],
        blockIndex: 0,
        cursor: 0,
        warmupDone: true,
      });
      tx.objectStore('sets').put({
        id: 'old-set',
        sessionId: 'old',
        date: '2026-11-30',
        exerciseId: 'seated-cable-row',
        slotExerciseId: 'seated-cable-row',
        blockIndex: 0,
        slotIndex: 0,
        setIndex: 0,
        weight: w,
        reps: 10,
        isAlternative: false,
        kind: 'work',
        timestamp: 1500,
      });
      await new Promise((res) => (tx.oncomplete = res));
      idb.close();
    }, weight);
  }
  async function finishWithWeight(kg: string) {
    await startWorkout(page);
    await expect(page.getByRole('textbox').first()).not.toHaveValue(''); // last time's weight is pre-filled first
    await page.getByRole('textbox').first().fill(kg);
    await logSet(page);
    await skipRest(page);
    await page.getByRole('button', { name: 'المزيد' }).click();
    await page.getByRole('button', { name: /أنهي تمرين اليوم/ }).click();
    await expect(page.getByTestId('done-title')).toBeVisible();
  }
  // Previous best 10 kg → 12.5 kg is a +25% record → gift.
  await setup(page, '2026-12-02');
  await seedEarlier(10);
  await page.reload();
  await finishWithWeight('12.5');
  await expect(page.getByTestId('gift')).toContainText('عندك هدية مني');
  await page.getByRole('button', { name: 'رجوع لليوم' }).click();
  await expect(page.getByTestId('done-today')).toContainText('خلصتي تمرين اليوم');
  await expect(page.getByText('عندك هدية مني 🎁')).toBeVisible();
});

test('a small record (+10%) has no gift', async ({ page }) => {
  await setup(page, '2026-12-02');
  await page.evaluate(async () => {
    const open = indexedDB.open('khotati');
    const idb: IDBDatabase = await new Promise((res, rej) => {
      open.onsuccess = () => res(open.result);
      open.onerror = () => rej(open.error);
    });
    const tx = idb.transaction(['sessions', 'sets'], 'readwrite');
    tx.objectStore('sessions').put({
      id: 'old',
      date: '2026-11-30',
      dayId: 'A',
      week: 1,
      startedAt: 1000,
      finishedAt: 2000,
      status: 'done',
      light: false,
      blocks: [],
      blockIndex: 0,
      cursor: 0,
      warmupDone: true,
    });
    tx.objectStore('sets').put({
      id: 'old-set',
      sessionId: 'old',
      date: '2026-11-30',
      exerciseId: 'seated-cable-row',
      slotExerciseId: 'seated-cable-row',
      blockIndex: 0,
      slotIndex: 0,
      setIndex: 0,
      weight: 20,
      reps: 10,
      isAlternative: false,
      kind: 'work',
      timestamp: 1500,
    });
    await new Promise((res) => (tx.oncomplete = res));
    idb.close();
  });
  await page.reload();
  await startWorkout(page);
  await expect(page.getByRole('textbox').first()).not.toHaveValue(''); // last time's weight is pre-filled first
  await page.getByRole('textbox').first().fill('22');
  await logSet(page);
  await skipRest(page);
  await page.getByRole('button', { name: 'المزيد' }).click();
  await page.getByRole('button', { name: /أنهي تمرين اليوم/ }).click();
  await expect(page.getByTestId('done-title')).toBeVisible();
  await expect(page.getByTestId('gift')).toHaveCount(0);
});

test('the schedule page lists the four sessions in order, no weekdays', async ({ page }) => {
  await setup(page, '2026-12-10');
  await page.goto('/more/info/week?date=2026-12-10');
  const days = page.locator('main ul.space-y-2 > li');
  await expect(days).toHaveCount(4);
  await expect(days.first()).toContainText('يوم التمرين الأول');
  await expect(days.last()).toContainText('يوم التمرين الرابع');
  await expect(page.locator('main')).not.toContainText(/الأحد|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة|السبت/);
});

test('smart hint: after a gap she is welcomed back (no blame) and can start a light day', async ({ page }) => {
  await setup(page, '2026-12-01');
  await expect(page.getByText('من متابعتي لك')).toHaveCount(0); // nothing to say yet
  await seedDone(page, 1); // her only session was on 1 Nov
  await expect(page.getByText('حمدلله على السلامة')).toBeVisible();
  await expect(page.locator('main')).not.toContainText(/فاتك|قصرتي|تأخرتي/);
  await page.getByRole('button', { name: 'ابدئي يوم خفيف' }).click();
  await expect(page.getByText(/تمرين 1 من 5/)).toBeVisible();
});

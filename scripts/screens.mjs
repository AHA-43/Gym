// Screenshot tour of every screen (QA). Usage: node scripts/screens.mjs <outDir> [width] [height]
import { chromium } from 'playwright';
const [out = 'shots', W = '390', H = '844'] = process.argv.slice(2);
const base = process.env.BASE ?? 'http://localhost:4173';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: +W, height: +H }, locale: 'ar' });
const p = await ctx.newPage();
const errors = [];
p.on('pageerror', (e) => errors.push(String(e)));
p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
let n = 0;
const shot = async (name, full = false) => {
  await p.waitForTimeout(350);
  await p.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${name}.png`, fullPage: full });
};
await p.goto(`${base}/?date=2026-11-29`);
await p.getByRole('button', { name: 'تخطي' }).click();
await p.waitForURL(`${base}/`);
await shot('today-sunday');
await p.getByRole('button', { name: 'ابدئي التمرين' }).click();
// exercise 1: learn then 2 sets
await p.getByRole('button', { name: 'خلصت الجولة الخفيفة' }).click();
for (let s = 0; s < 2; s++) {
  await p.getByRole('button', { name: /^تم/ }).click();
  if (s === 0) await shot('rest');
  await p.getByRole('button', { name: /تخطي الراحة|يلا نكمل/ }).click();
}
await shot('workout-ex2-learn');
await p.getByRole('button', { name: 'المزيد' }).click();
await shot('more-sheet');
await p.keyboard.press('Escape');
await p.getByRole('button', { name: 'مشغول؟' }).click();
await shot('busy-sheet');
await p.keyboard.press('Escape');
await p.getByRole('button', { name: 'أحس بألم' }).click();
await shot('pain-sheet');
await p.keyboard.press('Escape');
await p.getByRole('button', { name: 'أضيفي إعدادات الجهاز' }).click();
await shot('machine-sheet');
await p.keyboard.press('Escape');
await p.getByRole('button', { name: 'ترتيب التمارين' }).click();
await shot('order-sheet');
await p.keyboard.press('Escape');
for (const path of [
  '/progress',
  '/progress?tab=body',
  '/habits',
  '/more',
  '/more/info/inbody',
  '/more/info/goals',
  '/more/info/nutrition',
  '/more/info/cardio',
  '/more/settings',
  '/more/exercises/leg-press',
  '/train',
  '/styleguide',
]) {
  await p.goto(base + path);
  await shot(path.replace(/[/?=]/g, '_'), path === '/styleguide');
}
await p.goto(`${base}/?date=2026-11-30`);
await shot('today-rest-day');
await p.goto(`${base}/?date=2026-12-05`);
await shot('today-saturday');
console.log('errors:', errors.join('\n') || 'none');
await b.close();

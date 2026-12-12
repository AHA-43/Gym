// Usage: npm run build && npx vite preview --port 4173 & node scripts/measure-perf.mjs
// Honest lab numbers (headless Chromium, mobile viewport, 4x CPU throttle). NOT a real-iPhone measurement.
import { chromium } from 'playwright';

const URL = process.env.URL ?? 'http://localhost:4173/?hints=0';
const browser = await chromium.launch();
const out = [];
for (let run = 0; run < 3; run++) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.addInitScript(() => {
    window.__m = { lcp: 0, cls: 0, inp: 0 };
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) window.__m.lcp = e.startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value;
    }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (e.interactionId) window.__m.inp = Math.max(window.__m.inp, e.duration);
    }).observe({ type: 'event', durationThreshold: 16, buffered: true });
  });
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  // get past onboarding so real screens are interacted with
  for (const name of ['يلا نبدأ', 'تخطي']) {
    const b = page.getByRole('button', { name }).first();
    if (await b.count()) {
      await b.click();
      await page.waitForTimeout(500);
    }
  }
  const skip = page.getByRole('button', { name: /تخطي/ });
  if (await skip.count())
    await skip
      .first()
      .click()
      .catch(() => {});
  await page.waitForTimeout(600);
  // taps: tabs, energy check-in, start/leave a workout, open a sheet
  for (const name of ['التقدم', 'صحتي', 'التمرين', 'اليوم', 'المزيد', 'اليوم']) {
    const t = page.getByRole('link', { name }).first();
    if (await t.count()) {
      await t.click();
      await page.waitForTimeout(450);
    }
  }
  const energy = page.getByText('عادي', { exact: true }).first();
  if (await energy.count()) {
    await energy.click();
    await page.waitForTimeout(300);
  }
  out.push(await page.evaluate(() => window.__m));
  await ctx.close();
}
await browser.close();
const med = (k) => out.map((o) => o[k]).sort((a, b) => a - b)[Math.floor(out.length / 2)];
console.log(
  JSON.stringify(
    { runs: out, median: { lcp_ms: Math.round(med('lcp')), cls: +med('cls').toFixed(3), inp_ms: Math.round(med('inp')) } },
    null,
    1,
  ),
);

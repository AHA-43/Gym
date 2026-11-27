// Generates PWA icons and iOS splash screens from inline HTML (run: node scripts/gen-icons.mjs).
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const font = readFileSync(resolve('node_modules/@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-700-normal.woff2')).toString('base64');
const css = `@font-face{font-family:P;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:700}
*{margin:0}body{font-family:P}`;
const mark = (s) => `<svg viewBox="0 0 64 64" width="${s}" height="${s}"><path d="M14 40h36M20 32v16M44 32v16M14 36v8M50 36v8" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="20" r="7" fill="#2E3A59"/></svg>`;
const icon = (size, pad, radius) => `<html><head><style>${css}</style></head><body style="width:${size}px;height:${size}px">
<div style="width:${size}px;height:${size}px;border-radius:${radius}px;background:linear-gradient(135deg,#6EA8DC,#A9CDEE 45%,#EE8FAA);display:flex;flex-direction:column;align-items:center;justify-content:center">
${mark(size * (1 - pad * 2) * 0.62)}
<div style="font-size:${size * (1 - pad * 2) * 0.2}px;color:#2E3A59;line-height:1;margin-top:${size * 0.01}px">خطتي</div></div></body></html>`;
const splash = (w, h) => `<html dir="rtl"><head><style>${css}</style></head><body style="width:${w}px;height:${h}px;background:#F8FAFD;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:${w * 0.04}px">
<div style="width:${w * 0.32}px;height:${w * 0.32}px;border-radius:${w * 0.08}px;background:linear-gradient(135deg,#6EA8DC,#EE8FAA);display:flex;align-items:center;justify-content:center">${mark(w * 0.22)}</div>
<div style="font-size:${w * 0.08}px;color:#2E3A59">خطتي</div></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage();
async function shot(html, w, h, out) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  writeFileSync(out, await page.screenshot({ type: 'png', omitBackground: false }));
}
await shot(icon(192, 0, 0), 192, 192, 'public/icons/icon-192.png');
await shot(icon(512, 0, 0), 512, 512, 'public/icons/icon-512.png');
await shot(icon(512, 0.1, 0), 512, 512, 'public/icons/maskable-512.png');
await shot(icon(180, 0, 0), 180, 180, 'public/icons/apple-touch-icon.png');
for (const [w, h] of [[750, 1334], [828, 1792], [1125, 2436], [1170, 2532], [1179, 2556], [1284, 2778], [1290, 2796]]) {
  await shot(splash(w, h), w, h, `public/splash/splash-${w}x${h}.png`);
}
await browser.close();
console.log('icons + splash generated');

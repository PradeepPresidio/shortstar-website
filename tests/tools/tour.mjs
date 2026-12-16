// node tests/tools/tour.mjs <w> <h> <prefix>  — scroll through each section and screenshot (software GL)
import { chromium } from '@playwright/test';
const [w = '1440', h = '900', prefix = 'tour'] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: +w, height: +h }, hasTouch: +w < 800 });
const page = await ctx.newPage();
const logs = [];
page.on('console', (m) => { if (m.type() === 'error') logs.push(m.text().slice(0, 200)); });
page.on('pageerror', (e) => logs.push('pageerror ' + e.message.slice(0, 200)));
await page.goto('http://localhost:3100/');
await page.waitForTimeout(3000);
for (const id of ['home', 'spotlight', 'discover', 'worlds', 'about', 'journey', 'contact']) {
  await page.evaluate((i) => document.getElementById(i)?.scrollIntoView({ behavior: 'instant' }), id);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `shots/${prefix}-${id}.png` });
}
console.log(logs.length ? [...new Set(logs)].join('\n') : 'no console errors');
await browser.close();

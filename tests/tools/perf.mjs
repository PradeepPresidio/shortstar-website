// node tests/tools/perf.mjs <hash> <quality> [dpr] [w h]  — real GPU (headed), prints fps
import { chromium } from '@playwright/test';
const [hash = 'home', quality = 'auto', dpr = '2', w = '1440', h = '900'] = process.argv.slice(2);
const browser = await chromium.launch({ headless: false, args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
const ctx = await browser.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr });
await ctx.addInitScript((q) => localStorage.setItem('shortstar-deck-v1', JSON.stringify({ quality: q, reducedMotion: false, viewed: [], medals: [], stars: [] })), quality);
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 200)));
await page.goto(`http://localhost:3000/`);
await page.waitForTimeout(1500);
await page.mouse.move(700, 450);
await page.evaluate((i) => document.getElementById(i)?.scrollIntoView({ behavior: 'instant' }), hash);
await page.waitForTimeout(3000);
let moving = true;
(async () => { let a = 0; while (moving) { a += 0.25; await page.mouse.move(720 + Math.cos(a) * 400, 450 + Math.sin(a * 1.3) * 300).catch(() => {}); await page.waitForTimeout(16); } })();
const r = await page.evaluate(() => new Promise((res) => {
  let n = 0, t0 = performance.now(), worst = 0, last = t0;
  const f = (t) => { n++; worst = Math.max(worst, t - last); last = t; if (t - t0 < 4000) requestAnimationFrame(f); else res({ fps: +(n / ((t - t0) / 1000)).toFixed(1), worstMs: Math.round(worst) }); };
  requestAnimationFrame(f);
}));
moving = false;
const info = await page.evaluate(() => { const c = document.querySelector('canvas'); const gl = c?.getContext('webgl2'); const e = gl?.getExtension('WEBGL_debug_renderer_info'); return { canvas: c ? `${c.width}x${c.height}` : null, gpu: e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?' }; });
console.log(hash, quality, 'dpr', dpr, JSON.stringify(r), JSON.stringify(info));
await browser.close();

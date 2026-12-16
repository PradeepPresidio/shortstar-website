import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';

const VIEWPORTS = [
  { name: 'phone', width: 375, height: 812 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'ultrawide', width: 2560, height: 1080 },
];
const SHOTS = path.join(__dirname, '..', 'shots', 'e2e');
fs.mkdirSync(SHOTS, { recursive: true });
const IGNORE = /GPU stall|ReadPixels/i;
const SECTIONS = ['home', 'spotlight', 'discover', 'worlds', 'about', 'journey', 'contact'];

for (const vp of VIEWPORTS) {
  test(`renders every section without errors @ ${vp.name}`, async ({ page }) => {
    test.setTimeout(400_000);
    const errors: string[] = [];
    const requests: string[] = [];
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error' && !IGNORE.test(m.text())) errors.push(m.text()); });
    page.on('request', (r) => requests.push(r.url()));
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    await page.setViewportSize(vp);
    await page.goto('/');
    await page.waitForTimeout(1500);
    for (const id of SECTIONS) {
      await page.evaluate((i) => document.getElementById(i)?.scrollIntoView({ behavior: 'instant' }), id);
      await page.waitForTimeout(700);
      await page.screenshot({ path: path.join(SHOTS, `${vp.name}-${id}.png`) });
    }
    // the page never scrolls sideways
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
    expect(requests.filter((u) => /\.(png|jpe?g|webp|gif|avif|glb|gltf|hdr|ktx2|mp3|wav|ogg|m4a)(\?|$)/i.test(u))).toEqual([]);
    // the 3D canvas is mounted
    await expect(page.locator('.scene canvas')).toHaveCount(1);
  });
}

test('every in-page link has a target and every link click stays on the page', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href')!));
  for (const h of hrefs) {
    if (h.startsWith('#')) expect(await page.locator(h).count(), `target for ${h}`).toBe(1);
    else expect(h, 'no off-site or broken links').toMatch(/^$/);
  }
  const links = page.locator('a[href^="#"]');
  const n = await links.count();
  for (let i = 0; i < n; i++) {
    const l = links.nth(i);
    if (!(await l.isVisible())) continue;
    await l.click();
    await page.waitForTimeout(150);
    expect(new URL(page.url()).pathname).toBe('/');
    expect(await page.title()).not.toMatch(/not found|404/i);
  }
});

test('mobile menu opens and navigates', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.getByRole('button', { name: /open navigation/i }).click();
  await page.getByRole('link', { name: 'Our story' }).first().click();
  await expect(page.locator('#about')).toBeInViewport();
});

test('filters, search and film detail work', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const cards = page.locator('.films li');
  await expect(cards).toHaveCount(6);
  await page.getByRole('button', { name: 'Sci-Fi', exact: true }).click();
  await expect(cards).toHaveCount(1);
  await page.getByRole('button', { name: 'All films' }).click();
  await page.getByRole('searchbox').fill('echo');
  await expect(cards).toHaveCount(1);
  await page.getByRole('searchbox').fill('');
  await page.getByRole('button', { name: /under 20 min/i }).click();
  expect(await cards.count()).toBeLessThan(6);
  await page.getByRole('button', { name: /under 20 min/i }).click();
  await cards.first().getByRole('button').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('contact form validates and submits to a mocked endpoint', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const form = page.locator('form');
  await form.getByRole('button', { name: /send your message/i }).click();
  await expect(page.getByRole('alert').first()).toBeVisible();
  await form.getByLabel(/your name/i).fill('Ada');
  await form.getByLabel(/email/i).fill('ada@example.com');
  await form.getByLabel(/here to/i).selectOption({ index: 1 });
  await form.getByLabel(/your message/i).fill('Hello there');
  await form.getByRole('switch').check({ force: true });
  await form.getByRole('button', { name: /send your message/i }).click();
  await expect(page.getByText(/message sent/i)).toBeVisible();
});

test('axe: no serious or critical violations', async ({ page }) => {
  await page.goto('/');
  await page.waitForTimeout(1500);
  const r = await new AxeBuilder({ page }).analyze();
  const bad = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(bad.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
});

test('every /content string is on the page', async ({ page }) => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'content', 'site.ts'), 'utf8') + fs.readFileSync(path.join(__dirname, '..', 'content', 'films.ts'), 'utf8');
  const strings = [...src.matchAll(/'([A-Z][^'\\]{14,}?)'/g)].map((m) => m[1]);
  await page.goto('/');
  const text = await page.evaluate(() => {
    const out: string[] = [document.body.textContent ?? ''];
    document.querySelectorAll('*').forEach((el) => { for (const a of ['placeholder', 'aria-label', 'alt']) { const v = el.getAttribute(a); if (v) out.push(v); } });
    return out.join(' ');
  });
  const norm = (s: string) => s.replace(/\s+/g, ' ').toLowerCase();
  // copy that only appears on interaction (form errors, toasts, the old Deck UI) is not static page text
  const UI = /error|went wrong|Thank you\. Your story|Please |Scroll to short films|Open navigation|Close track|View all|Collect all|Drag |Playing |Jump to|Settings|Keyboard|Play \/|Runtime|Star Deck|Previous|Next chapter|Lift the|Drop the|Double-tap|THE LONG WAY HOME, 19|Liquid Credits|Illustrative title|The Liquid Star|Short films\. Long-lasting|For the love of|Your story deserves|Film submission|General enquiry|chapter menu|Press PLAY|Warming up/i;
  const miss = strings.filter((s) => !UI.test(s) && !norm(text).includes(norm(s)));
  expect(miss.slice(0, 20)).toEqual([]);
});

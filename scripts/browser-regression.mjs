import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin = 'http://127.0.0.1:4173';
const output = process.env.SCREENSHOT_DIR || 'regression-screenshots';
const widths = [320, 390, 768, 920, 1024, 1440];
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
async function visible(locator) {
  await locator.waitFor({ state: 'visible', timeout: 10000 });
}
async function layout(page, width) {
  const viewport = await page.evaluate(() => ({
    scroll: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    width: document.documentElement.clientWidth
  }));
  assert(viewport.scroll <= viewport.width + 1, 'Horizontal overflow at ' + width + 'px: ' + JSON.stringify(viewport));
  await visible(page.locator('h1').first());
}
async function anchors(page) {
  assert.deepEqual(await page.locator('a[href^="#"]').evaluateAll(links => links
    .map(a => a.getAttribute('href')).filter(h => h.length > 1 && !document.getElementById(decodeURIComponent(h.slice(1))))), [], 'Broken internal anchor');
}
async function avatar(page) {
  const img = page.locator('header img.brand-avatar');
  await visible(img);
  await img.evaluate(el => el.decode());
  assert(await img.evaluate(el => el.naturalWidth > 0 && el.getBoundingClientRect().width >= 30), 'Avatar missing or disproportionately small');
}
try {
  for (const width of widths) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, serviceWorkers: 'block' });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      
      if (url.origin === 'https://raw.githubusercontent.com' && url.pathname.startsWith('/bhigfhavee/bhigfhavee/83acfea36f16cdaa264acb3859160d124f931a21/assets/')) return route.continue();
      if (url.origin === origin && ['GET', 'HEAD'].includes(route.request().method())) return route.continue();
      return route.abort();
    });
    const goto = async route => {
      const res = await page.goto(origin + route, { waitUntil: 'networkidle' });
      assert(res?.ok(), 'Failed route ' + route);
    };
    try {
      await goto('/');
      await layout(page, width);
      await anchors(page);
      await avatar(page);
      assert.match(await page.locator('meta[name="description"]').getAttribute('content'), /creator and owner of NOVARA/i);
      const novara = page.locator('.project').filter({ has: page.getByRole('heading', { name: 'NOVARA', exact: true }) });
      assert.match(await novara.innerText(), /Owned by Bhigfhavee/);
      assert.match(await novara.innerText(), /technical assistance/);
      await visible(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' }));
      await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' }).click();
      assert.equal(new URL(page.url()).hash, '#work');
      await visible(page.locator('#work'));
      await page.evaluate(() => window.scrollTo(0,0));
      await page.screenshot({ path: path.join(output, 'home-' + width + '.png') });
      assert.deepEqual(errors, [], 'Uncaught browser errors at ' + width);
      console.log('PASS ' + width + 'px');
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}

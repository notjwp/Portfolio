/**
 * Renders /og to public/og.png at exactly 1200x630.
 *
 * RE-RUN THIS whenever the name, role or domain changes — the card is a static
 * PNG and will otherwise keep advertising the old text.
 *
 *   npx astro dev --background
 *   npm run og
 *   npx astro dev stop
 *
 * Uses the Playwright dev-dependency that `npm run shot` already needs, so the
 * OG card costs no new dependency at all.
 */
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const base = process.env.BASE_URL ?? 'http://localhost:4321';
const out = 'public/og.png';

await mkdir('public', { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  // 1 — social scrapers want exactly 1200x630, not a 2x asset.
  deviceScaleFactor: 1,
});

const problems = [];
page.on('pageerror', (e) => problems.push(e.message));
page.on('requestfailed', (r) => problems.push(`failed: ${r.url()}`));

await page.goto(`${base}/og`, { waitUntil: 'networkidle' });
// The bitmap face is font-display: block; screenshotting before it lands would
// bake the fallback into the card.
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(250);

const card = page.locator('[data-og-card]');
await card.screenshot({ path: out });

const box = await card.boundingBox();
console.log(`${out}  ${Math.round(box.width)}x${Math.round(box.height)}`);
if (box.width !== 1200 || box.height !== 630) {
  console.log('   ⚠ expected exactly 1200x630 — social cards will be cropped');
}
if (problems.length) for (const p of problems) console.log(`   ${p}`);

await browser.close();
process.exit(problems.length || box.width !== 1200 ? 1 : 0);

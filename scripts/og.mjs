/**
 * Photographs the first page to public/og.jpg, 1200x630: the picture a chat or
 * a social network shows next to a link to the site.
 *
 * Run it again whenever the About poster changes.
 *
 *   npx astro dev --background
 *   npm run og
 *   npx astro dev stop
 */
import { chromium } from 'playwright';

const base = process.env.BASE_URL ?? 'http://localhost:4321';
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });

await page.goto(base);
await page.waitForSelector('html.live', { timeout: 60_000 });
// the page draws itself first
await page.waitForTimeout(5000);
await page.addStyleTag({ content: '#dial, #music { display: none !important; }' });
await page.waitForTimeout(200);
await page.screenshot({ path: 'public/og.jpg', quality: 84 });
await browser.close();

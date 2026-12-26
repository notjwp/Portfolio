/**
 * Accessibility audit: axe-core on every page, plus the things this site
 * depends on that no generic tool knows to check.
 *
 *   npx astro dev --background
 *   npm run a11y
 *
 * Exits non-zero on any axe violation or failed check.
 */
import { chromium } from 'playwright';
import { createRequire } from 'node:module';

const axePath = createRequire(import.meta.url).resolve('axe-core');
const base = process.env.BASE_URL ?? 'http://localhost:4321';
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

let failures = 0;
const check = (ok, text, more = '') => {
  if (!ok) failures++;
  console.log(`   ${ok ? '✓' : '✗'} ${text}${ok ? '' : ` ${more}`}`);
};

const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });

async function open(path, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  // nothing leaves the machine: no Gmail tab, no mail program
  await context.route((url) => url.origin !== new URL(base).origin, (route) => route.abort());
  const page = await context.newPage();
  await page.goto(base + path);
  await page.waitForSelector('html.live, html.still, header', { state: 'attached', timeout: 60_000 });
  await page.waitForTimeout(1500);
  return page;
}

async function axe(page, name) {
  await page.addScriptTag({ path: axePath });
  const { violations } = await page.evaluate(() => window.axe.run(document, { resultTypes: ['violations'] }));
  check(!violations.length, `axe: ${name}`);
  for (const v of violations) console.log(`     ${v.id} (${v.impact}): ${v.help}\n       ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join('\n       ')}`);
}

console.log('pages');
for (const [path, name, options] of [
  ['/', 'home', {}],
  ['/', 'home without motion', { reducedMotion: 'reduce' }],
  ['/', 'home on a phone', PHONE],
  ['/', 'home on a phone without motion', { ...PHONE, reducedMotion: 'reduce' }],
  ['/nope', '404', {}],
  ['/resume', 'resume', {}],
]) {
  const page = await open(path, options);
  await axe(page, name);
  await page.context().close();
}

console.log('keyboard');
{
  const page = await open('/');
  const here = () => page.evaluate(() => document.activeElement?.textContent.trim());
  await page.keyboard.press('Tab');
  check((await here()) === 'Menu', 'Tab lands on the menu first', `(on "${await here()}")`);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(900);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  check((await here()) === 'Chatbot', 'and goes on through the open ring', `(on "${await here()}")`);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(3000);
  check((await page.getAttribute('html', 'data-at')) === 'chatbot', 'Enter on Chatbot goes there');
  check((await page.locator('#ways [aria-current]').textContent()).trim() === 'Chatbot', 'the menu marks where you are');
  await page.context().close();
}

console.log('phone menu');
{
  const page = await open('/', PHONE);
  await page.tap('#menu');
  check((await page.getAttribute('#menu', 'aria-expanded')) === 'true', 'opens');
  await page.waitForTimeout(900);
  await axe(page, 'open menu');
  const small = await page.$$eval('#ways a, #menu, .side, .leaf a', (all) => all.filter((n) => n.offsetParent && n.getBoundingClientRect().height < 44).length);
  check(!small, 'every target is at least 44 px high', `(${small} are not)`);
  await page.keyboard.press('Escape');
  check((await page.getAttribute('#menu', 'aria-expanded')) === 'false', 'Escape closes it');
  await page.context().close();
}

console.log('mail');
for (const path of ['/', '/nope', '/resume']) {
  const page = await open(path);
  check(!(await page.locator('a[href^="mailto:"]').count()), `no mailto: link on ${path}`);
  await page.context().close();
}

await browser.close();
console.log(failures ? `\n${failures} failed` : '\nall good');
process.exit(failures ? 1 : 0);

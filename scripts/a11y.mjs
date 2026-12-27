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

async function open(path, options = {}, before) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  // nothing leaves the machine: no Gmail tab, no mail program
  await context.route((url) => url.origin !== new URL(base).origin, (route) => route.abort());
  const page = await context.newPage();
  if (before) await page.addInitScript(before);
  await page.goto(base + path);
  await page.waitForSelector(path === '/resume' ? 'header' : 'html.live, html.still', { state: 'attached', timeout: 60_000 });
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
  ['/', 'home on a phone on its side', { ...PHONE, viewport: { width: 844, height: 390 } }],
  ['/', 'home on a phone without motion', { ...PHONE, reducedMotion: 'reduce' }],
  ['/nope', '404', {}],
  ['/nope', '404 on a phone', PHONE],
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

console.log('music');
{
  const page = await open('/');
  if (!(await page.locator('#music').count())) console.log('  no public/music.mp3, so no coin');
  else {
    const pressed = () => page.getAttribute('#music', 'aria-pressed');
    await page.waitForTimeout(1500);
    // some browsers let it start by itself, the others wait for the first click, tap or key
    if ((await pressed()) === 'false') await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(1500);
    check((await pressed()) === 'true', 'on by itself, with the first key at the latest');
    await axe(page, 'while it plays');
    await page.focus('#music');
    await page.keyboard.press('Enter');
    check((await pressed()) === 'false', 'Enter on the coin stops it');
    await page.waitForTimeout(700);
    await page.evaluate(() => document.activeElement.blur());
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(800);
    check((await pressed()) === 'false', 'and other keys do not start it again');
    await page.focus('#music');
    await page.keyboard.press('Enter');
    check((await pressed()) === 'true', 'only the coin does');
  }
  await page.context().close();
}

console.log('phone menu');
{
  const page = await open('/', PHONE);
  await page.tap('#menu');
  check((await page.getAttribute('#menu', 'aria-expanded')) === 'true', 'opens');
  await page.waitForTimeout(900);
  await axe(page, 'open menu');
  const small = await page.$$eval('#ways a, #menu, .side, #music', (all) => all.filter((n) => n.offsetWidth && Math.min(n.offsetWidth, n.offsetHeight) < 44).length);
  check(!small, 'every target is at least 44 px', `(${small} are not)`);
  await page.keyboard.press('Escape');
  check((await page.getAttribute('#menu', 'aria-expanded')) === 'false', 'Escape closes it');
  await page.context().close();
}

console.log('phone held upright: the page lies on its side');
{
  const page = await open('/', PHONE);
  const look = () => page.evaluate(() => {
    const stage = document.getElementById('stage');
    return { wide: stage.clientWidth > stage.clientHeight, turned: document.documentElement.classList.contains('turned'), sheets: [...document.querySelectorAll('.leaf')].filter((n) => n.offsetHeight > 1).length, at: document.documentElement.dataset.at, over: getComputedStyle(document.getElementById('turn')).visibility };
  });
  await page.waitForTimeout(600);
  const start = await look();
  check(start.turned && start.wide && !start.sheets, 'the posters are wide, without sheets', JSON.stringify(start));
  check(start.over === 'hidden', '"Turn your phone" goes by itself');
  await page.reload();
  const again = await look();
  check(again.turned && again.over === 'hidden', 'and never comes again');
  await page.waitForSelector('html.live');
  await page.waitForTimeout(1500);
  await page.tap('#menu');
  await page.waitForTimeout(900);
  await page.tap('#ways a[href="#sentinel"]');
  await page.waitForTimeout(3000);
  check((await look()).at === 'sentinel' && (await page.evaluate(() => scrollX < 0 && scrollY === 0)), 'the way through goes along the phone');
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(1500);
  const side = await look();
  check(!side.turned && side.wide && side.at === 'sentinel', 'turning it keeps your place', JSON.stringify(side));
  await page.setViewportSize(PHONE.viewport);
  await page.waitForTimeout(1500);
  check((await look()).at === 'sentinel', 'and so does turning it back');
  await page.tap('#menu');
  await page.waitForTimeout(900);
  await page.tap('#ways a[href="#contact"]');
  await page.waitForTimeout(3500);
  const box = await page.locator('#desk textarea').boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(500);
  const field = await page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return { form: !!document.activeElement.form, upright: r.width > r.height, size: parseFloat(getComputedStyle(document.activeElement).fontSize) }; });
  check(field.form && field.upright && field.size >= 16, 'the form gets up for the keyboard', JSON.stringify(field));
  await axe(page, 'the form while writing');
  await page.tap('#desk .back');
  await page.waitForTimeout(400);
  check(!(await page.evaluate(() => document.documentElement.classList.contains('writing'))), 'and lies down again');
  await page.context().close();
}

console.log('when the 3D cannot start');
for (const [name, options] of [['on a phone', PHONE], ['on a phone on its side', { ...PHONE, viewport: { width: 844, height: 390 } }]]) {
  const page = await open('/', options, () => {
    window.Worker = undefined;
    window.createImageBitmap = () => Promise.reject(new DOMException('cannot read this', 'InvalidStateError'));
  });
  await page.waitForSelector('html.still', { timeout: 20_000 }).catch(() => {});
  const seen = await page.evaluate(() => ({
    still: /\bstill\b/.test(document.documentElement.className) && !/\b(chain|live)\b/.test(document.documentElement.className),
    gaps: [...document.querySelectorAll('.leaf')].map((n) => Math.round(n.getBoundingClientRect().top - n.previousElementSibling.getBoundingClientRect().bottom)),
    form: getComputedStyle(document.querySelector('#desk form')).visibility,
  }));
  check(seen.still, `${name}: the still page takes over`);
  check(seen.gaps.length > 0 && seen.gaps.every((gap) => gap <= 0), `${name}: every sheet follows its picture`, `(gaps: ${seen.gaps})`);
  check(seen.form === 'visible', `${name}: the form is there`);
  await page.context().close();
}

console.log('when the code itself does not arrive');
{
  const page = await open('/', PHONE, () => { window.visits = (Number(sessionStorage.visits) || 0) + 1; sessionStorage.visits = window.visits; });
  await page.route('**/_astro/*.js', (route) => route.abort());
  await page.evaluate(() => { sessionStorage.clear(); });
  await page.reload();
  await page.waitForSelector('html.still', { timeout: 20_000 }).catch(() => {});
  const seen = await page.evaluate(() => ({
    still: document.documentElement.classList.contains('still'),
    visits: window.visits,
    sheets: [...document.querySelectorAll('.leaf')].filter((n) => getComputedStyle(n).visibility === 'visible' && n.offsetHeight > 300).length,
  }));
  check(seen.visits === 2, 'it tries once more, and only once', `(${seen.visits} visits)`);
  check(seen.still && seen.sheets === 5, 'then the still page takes over', `(still: ${seen.still}, sheets: ${seen.sheets})`);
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

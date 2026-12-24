/**
 * Accessibility audit: axe-core on every route, plus the behaviours this
 * site depends on that no generic tool knows to check.
 *
 *   npx astro dev --background
 *   npm run a11y
 *
 * Exits non-zero on any axe violation or failed check.
 */
import { chromium, devices } from 'playwright';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const axePath = require.resolve('axe-core');

const base = process.env.BASE_URL ?? 'http://localhost:4321';
const ROUTES = ['/', '/work', '/work/noesis', '/about', '/contact', '/resume', '/nope'];

let failures = 0;
const fail = (msg) => {
  failures++;
  console.log(`   ✗ ${msg}`);
};
const pass = (msg) => console.log(`   ✓ ${msg}`);
const check = (ok, good, bad) => (ok ? pass(good) : fail(bad));

const browser = await chromium.launch();

/**
 * A visitor who has pressed Enter once this session never sees the loader
 * again, so the pages are audited in that state. The loader itself gets its
 * own section below.
 */
async function context(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  await ctx.addInitScript(() => sessionStorage.setItem('entered', '1'));
  return ctx;
}

/**
 * Scroll-linked headlines dim words that have not been reached yet. That is
 * a transient state of real text, so axe sees every word as a reader does
 * once it has scrolled into place. The unlit hero lines are the one dimmed
 * text that stays dim by design; they are aria-hidden (the h1 carries a
 * clean copy) and go full strength under prefers-contrast, checked below.
 */
const settle = async (page) => {
  await page.evaluate(() => document.querySelectorAll('.reveal-words .w').forEach((w) => w.classList.add('on')));
  await page.waitForTimeout(500); // the colour transition, so axe reads the end state
};

/**
 * Two passes. Every rule runs on the whole page except colour contrast,
 * which skips what WCAG 1.4.3 exempts: aria-hidden decoration (the watermark
 * words, empty sticker slots, the unlit hero lines) and the product mocks,
 * which are pictures drawn in HTML (aria-hidden; the link around each one
 * carries the name).
 */
const axe = async (page) => {
  await page.addScriptTag({ path: axePath });
  return page.evaluate(async () => {
    const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
    // @ts-ignore injected global
    const all = await window.axe.run(document, {
      runOnly: tags,
      rules: { 'color-contrast': { enabled: false } },
    });
    // @ts-ignore injected global
    const contrast = await window.axe.run(
      { exclude: [['[aria-hidden="true"]']] },
      { runOnly: ['color-contrast'] },
    );
    return {
      violations: [...all.violations, ...contrast.violations],
      passes: [...all.passes, ...contrast.passes],
    };
  });
};

// ─── Every route ────────────────────────────────────────────────────────────
{
  const ctx = await context();
  for (const route of ROUTES) {
    console.log(`\n─── ${route === '/nope' ? '/404 (via unmatched route)' : route} ───`);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + route, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);
    await settle(page);

    const results = await axe(page);
    if (results.violations.length === 0) pass(`axe: 0 violations (${results.passes.length} checks passed)`);
    for (const v of results.violations) {
      fail(`axe [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} node(s))`);
      console.log(`      ${v.nodes[0]?.target?.join(' ')}`);
    }

    const inv = await page.evaluate(() => {
      const levels = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')]
        .filter((h) => !h.closest('[aria-hidden="true"]'))
        .map((h) => Number(h.tagName[1]));
      let skipped = null;
      for (let i = 1; i < levels.length; i++) {
        if (levels[i] > levels[i - 1] + 1) skipped = `h${levels[i - 1]} → h${levels[i]}`;
      }
      const canvases = [...document.querySelectorAll('canvas')];
      const focusables = [
        ...document.querySelectorAll(
          'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      ].filter((el) => !el.closest('[inert]'));
      return {
        h1: document.querySelectorAll('h1').length,
        skipped,
        canvasLoose: canvases.filter((c) => c.getAttribute('aria-hidden') !== 'true').length,
        canvasTotal: canvases.length,
        firstIsSkip: focusables[0]?.classList.contains('skip-link') ?? false,
      };
    });
    check(inv.h1 === 1, 'exactly one <h1>', `${inv.h1} <h1> elements (want 1)`);
    check(!inv.skipped, 'no skipped heading levels', `skipped heading level: ${inv.skipped}`);
    check(
      inv.canvasLoose === 0,
      `all ${inv.canvasTotal} canvas element(s) aria-hidden`,
      `${inv.canvasLoose} canvas element(s) not aria-hidden`,
    );
    check(inv.firstIsSkip, 'skip link is the first tab stop', 'skip link is not the first tab stop');
    check(errors.length === 0, 'no script errors', `script errors: ${errors.join(' | ')}`);
    await page.close();
  }
  await ctx.close();
}

// ─── Keyboard: the interactive pieces ──────────────────────────────────────
console.log('\n─── keyboard ───');
{
  const ctx = await context();
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);

  // Menu: opens, takes focus, hides from the tab order when closed, Escape
  // closes it and hands focus back to the toggle.
  const menuHidden = () =>
    page.evaluate(() => {
      const links = [...document.querySelectorAll('[data-menu] a')];
      return links.length > 0 && links.every((a) => !a.checkVisibility({ visibilityProperty: true }));
    });
  check(await menuHidden(), 'closed menu is out of the tab order', 'closed menu links are still reachable');
  await page.focus('[data-menu-toggle]');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(900);
  const open = await page.evaluate(() => ({
    expanded: document.querySelector('[data-menu-toggle]').getAttribute('aria-expanded'),
    focusInside: !!document.activeElement?.closest('[data-menu], [data-menu-toggle]'),
  }));
  check(open.expanded === 'true', 'menu toggle reports aria-expanded=true', 'menu toggle did not update aria-expanded');
  check(open.focusInside, 'focus stays with the open menu', 'focus left the open menu');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(900);
  const closed = await page.evaluate(() => ({
    expanded: document.querySelector('[data-menu-toggle]').getAttribute('aria-expanded'),
    onToggle: document.activeElement?.matches('[data-menu-toggle]'),
  }));
  check(closed.expanded === 'false' && (await menuHidden()), 'Escape closes the menu', 'Escape did not close the menu');
  check(closed.onToggle, 'focus returns to the menu toggle', 'focus was not returned to the menu toggle');

  // Hero sticker is a real toggle button.
  await page.focus('[data-hero-sticker]');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  check(
    (await page.getAttribute('[data-hero-sticker]', 'aria-pressed')) === 'true',
    'hero sticker toggles with Enter (aria-pressed)',
    'hero sticker did not toggle from the keyboard',
  );
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1600);

  // Status card cycles from the keyboard.
  const top = () =>
    page.evaluate(() => document.querySelector('[data-status-card]').style.getPropertyValue('--pos'));
  const before = await top();
  await page.focus('[data-status]');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  check((await top()) !== before, 'status card cycles with Enter', 'status card ignores the keyboard');

  await ctx.close();
}

// ─── Loader ─────────────────────────────────────────────────────────────────
console.log('\n─── loader (first visit) ───');
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelector('main')?.inert !== undefined);
  await page.waitForTimeout(150);
  const inert = await page.evaluate(() =>
    [...document.body.children].filter((c) => !c.matches('[data-loader]')).every((c) => c.inert),
  );
  check(inert, 'page behind the loader is inert', 'page behind the loader is reachable');
  // No click, no key: the loader must let the visitor in on its own.
  const gone = await page
    .waitForFunction(() => document.querySelector('[data-loader]')?.classList.contains('is-out'), null, { timeout: 8000 })
    .then(() => true, () => false);
  await page.waitForTimeout(1000);
  const after = await page.evaluate(() => ({
    live: [...document.body.children].every((c) => !c.inert),
    focusFree: !document.activeElement?.closest('[data-loader]'),
  }));
  check(
    gone && after.live && after.focusFree,
    'loader dismisses itself and frees the page',
    'loader did not dismiss on its own',
  );
  // The entrance must finish with its pieces actually on screen; the sticker
  // once ended it at zero size while every other check passed.
  await page.waitForTimeout(1500);
  const landed = await page.evaluate(() => {
    const s = document.querySelector('[data-hero-sticker]');
    const r = s.getBoundingClientRect();
    const letters = [...document.querySelectorAll('.hero__line .ch')];
    return {
      sticker: Math.round(r.width),
      shown: getComputedStyle(s).visibility === 'visible',
      letters: letters.every((l) => Number(getComputedStyle(l).opacity) > 0.99),
    };
  });
  check(
    landed.sticker >= 100 && landed.shown && landed.letters,
    `hero lands complete (sticker ${landed.sticker}px)`,
    `hero entrance left something hidden: ${JSON.stringify(landed)}`,
  );
  await page.close();
}
{
  // A key press hurries it: the page must open well before the full count.
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => document.fonts.ready);
  const t0 = Date.now();
  await page.keyboard.press('Space');
  const hurried = await page
    .waitForFunction(() => document.querySelector('[data-loader]')?.classList.contains('is-out'), null, { timeout: 1500 })
    .then(() => true, () => false);
  check(hurried, `a key press skips the count (${Date.now() - t0} ms)`, 'a key press does not hurry the loader');
  await page.close();
}

// ─── Reduced motion ─────────────────────────────────────────────────────────
console.log('\n─── reduced motion ───');
{
  const ctx = await context({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  const s = await page.evaluate(() => ({
    reducedClass: document.documentElement.classList.contains('reduced'),
    smooth: document.documentElement.classList.contains('lenis'),
    dimWords: document.querySelectorAll('.reveal-words .w:not(.on)').length,
    ring: parseFloat(getComputedStyle(document.querySelector('.stk__ring')).animationDuration) * 1000,
  }));
  check(s.reducedClass, 'html.reduced is set', 'html.reduced missing');
  check(!s.smooth, 'smooth scrolling is off (native scroll)', 'Lenis smooth scroll still running');
  check(s.dimWords === 0, 'every scroll-revealed word is lit', `${s.dimWords} word(s) still waiting on scroll`);
  check(s.ring < 1, 'sticker ring does not spin', `sticker ring still animating (${s.ring}ms)`);
  await ctx.close();
}

// ─── Nothing sits on top of a control ───────────────────────────────────────
/**
 * Display type is set far larger than its line height, and Boldonse's glyph
 * area overflows the line box; the browser hit-tests that overflow. At wide
 * desktop sizes the footer name once covered the whole footer link row and
 * swallowed every click, while every phone check passed. So: on wide
 * screens, the centre and both sides of every link and button must belong
 * to it.
 */
console.log('\n─── clickable (desktop) ───');
for (const width of [1440, 1920]) {
  const ctx = await context({ viewport: { width, height: 960 } });
  for (const route of ROUTES.filter((r) => r !== '/resume')) {
    const page = await ctx.newPage();
    await page.goto(base + route, { waitUntil: 'networkidle' });
    await page.waitForTimeout(900);
    const covered = await page.evaluate(async () => {
      const out = [];
      const name = (e) => (e ? `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).split(' ')[0]}` : 'nothing');
      for (const el of document.querySelectorAll('a[href], button')) {
        if (el.closest('[inert], [data-menu], .pin-spacer, [data-toast], [data-status]') || el.matches('.skip-link')) continue;
        el.scrollIntoView({ block: 'center' });
        await new Promise((r) => setTimeout(r, 30));
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || r.left >= innerWidth || r.right <= 0) continue;
        for (const fx of [0.5, 0.2, 0.8]) {
          const x = r.left + r.width * fx;
          if (x < 0 || x >= innerWidth) continue;
          const hit = document.elementFromPoint(x, r.top + r.height / 2);
          if (!(hit === el || el.contains(hit) || hit?.closest('a,button') === el)) {
            out.push(`${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 20)} (under ${name(hit)})`);
            break;
          }
        }
      }
      return out;
    });
    check(
      covered.length === 0,
      `${route} @ ${width}px: every link and button takes its own clicks`,
      `${route} @ ${width}px: ${covered.length} covered: ${covered.join(', ')}`,
    );
    await page.close();
  }
  await ctx.close();
}

// ─── More contrast ──────────────────────────────────────────────────────────
console.log('\n─── prefers-contrast: more ───');
{
  const ctx = await context({ contrast: 'more' });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  const c = await page.evaluate(() => {
    const fg = getComputedStyle(document.querySelector('.hero')).color;
    const lines = [...document.querySelectorAll('.hero__line')].filter((l) => getComputedStyle(l).color !== fg);
    const probe = document.createElement('span');
    probe.style.color = 'var(--dim)';
    document.body.append(probe);
    const dim = getComputedStyle(probe).color;
    probe.remove();
    const words = [...document.querySelectorAll('.reveal-words .w:not(.on)')].filter(
      (w) => getComputedStyle(w).color === dim,
    );
    return { lines: lines.length, words: words.length };
  });
  check(c.lines === 0, 'every hero line at full contrast', `${c.lines} hero line(s) still dimmed`);
  check(c.words === 0, 'no dimmed headline words', `${c.words} headline word(s) still dimmed`);
  await ctx.close();
}

// ─── Mobile ─────────────────────────────────────────────────────────────────
/**
 * A real phone context, not a narrow desktop window. 320px because it is the
 * narrowest phone still in use; the display type is sized against it.
 * Targets use WCAG 2.2 AA (2.5.8): at least 24px, probed with
 * elementFromPoint so padding-based hit areas count. Links inside running
 * text are exempt under the same criterion.
 */
console.log('\n─── mobile (320 + 390) ───');
for (const [width, route] of [
  [320, '/'],
  [390, '/'],
  [320, '/about'],
  [320, '/contact'],
  [320, '/work'],
  [390, '/work/the-sentinel'],
  [390, '/resume'],
  [320, '/nope'],
]) {
  const ctx = await browser.newContext({
    ...devices['iPhone 13'],
    viewport: { width, height: 664 },
    screen: { width, height: 664 },
  });
  await ctx.addInitScript(() => sessionStorage.setItem('entered', '1'));
  const page = await ctx.newPage();
  await page.goto(base + route, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);

  const m = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    bodyPx: parseFloat(getComputedStyle(document.body).fontSize),
  }));
  // The status card is a desktop extra; on these phone widths it must be
  // hidden (it used to sit over the text).
  const statusPeek = await page.evaluate(() => {
    const el = document.querySelector('[data-status]');
    // Hidden on phones by design (it covered the text); nothing to measure.
    if (!el || getComputedStyle(el).display === 'none') return null;
    const r = el.getBoundingClientRect();
    const y = r.top + r.height / 2;
    let w = 0;
    for (let x = 0; x < 80; x++) {
      const hit = document.elementFromPoint(x, y);
      if (hit && el.contains(hit)) w++;
    }
    return w;
  });
  const small = await page.evaluate(async () => {
    const bad = [];
    for (const el of document.querySelectorAll('a, button')) {
      // Pinned sections move on their own timeline, so a target's position
      // does not follow scrollIntoView; the toast is incidental (the probe's
      // own fast scrolling can summon it). Both are checked by hand.
      if (el.closest('[inert], [data-menu], .pin-spacer, [data-toast], [data-status]') || el.matches('.skip-link')) continue;
      const para = el.closest('p');
      if (para && para.textContent.trim().length > el.textContent.trim().length + 20) continue;
      el.scrollIntoView({ block: 'center' });
      await new Promise((r) => setTimeout(r, 10));
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.left > innerWidth || r.right < 0) continue;
      const cx = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2));
      const cy = r.top + r.height / 2;
      const owns = (y) => {
        const hit = document.elementFromPoint(cx, y);
        return hit === el || el.contains(hit) || hit?.closest('a,button') === el;
      };
      let h = 1;
      while (h < 30 && owns(cy - h / 2) && owns(cy + h / 2)) h += 2;
      if (h < 24) bad.push(`${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 18)} (${h}px)`);
    }
    return bad;
  });

  console.log(`  ${route} @ ${width}px`);
  check(m.overflow <= 0, 'no horizontal overflow', `${m.overflow}px horizontal overflow`);
  check(m.bodyPx >= 15, `body copy is ${m.bodyPx}px`, `body copy is only ${m.bodyPx}px`);
  check(small.length === 0, 'every target is at least 24px', `${small.length} target(s) under 24px: ${small.join(', ')}`);
  check(statusPeek === null, `status card is hidden at ${width}px`, `status card shows at ${width}px and covers text`);
  await ctx.close();
}

await browser.close();
console.log(`\n${failures === 0 ? '✓ all accessibility checks passed' : `✗ ${failures} failure(s)`}`);
process.exit(failures ? 1 : 0);

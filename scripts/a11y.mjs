/**
 * Accessibility audit: axe-core plus the invariants this site specifically
 * depends on, which no generic tool knows to check.
 *
 *   npx astro dev --background
 *   npm run a11y
 *
 * Exits non-zero on any axe violation or failed invariant.
 */
import { chromium } from 'playwright';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const axePath = require.resolve('axe-core');

const base = process.env.BASE_URL ?? 'http://localhost:4321';
const ROUTES = ['/', '/resume', '/nope'];

let failures = 0;
const fail = (msg) => {
  failures++;
  console.log(`   ✗ ${msg}`);
};
const pass = (msg) => console.log(`   ✓ ${msg}`);

const browser = await chromium.launch();

for (const route of ROUTES) {
  const label = route === '/nope' ? '/404 (via unmatched route)' : route;
  console.log(`\n─── ${label} ───`);

  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'no-preference',
  });
  await page.goto(base + route, { waitUntil: 'networkidle' });
  await page
    .waitForFunction(() => document.documentElement.hasAttribute('data-loaded'), null, {
      timeout: 6000,
    })
    .catch(() => {});

  /**
   * Wait for entrance animations to finish, not just for the loader to clear.
   *
   * At 600ms this intermittently flagged `.scroll` for colour contrast — it
   * sits inside a `Reveal kind="fade"` with a 620ms delay and an 800ms
   * transition, so axe was sampling it mid-fade at a lower effective opacity.
   * That is the harness measuring a transient state, not a real defect.
   */
  await page.waitForTimeout(2200);

  // ---- axe -----------------------------------------------------------------
  await page.addScriptTag({ path: axePath });
  const results = await page.evaluate(async () =>
    // @ts-ignore — injected global
    await window.axe.run(document, {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'],
    }),
  );

  if (results.violations.length === 0) {
    pass(`axe: 0 violations (${results.passes.length} checks passed)`);
  } else {
    for (const v of results.violations) {
      fail(`axe [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} node(s))`);
      console.log(`      ${v.nodes[0]?.target?.join(' ')}`);
    }
  }

  // ---- site-specific invariants --------------------------------------------
  const inv = await page.evaluate(() => {
    const out = {};
    const h1s = document.querySelectorAll('h1');
    out.h1Count = h1s.length;

    const levels = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) =>
      Number(h.tagName[1]),
    );
    let skipped = null;
    for (let i = 1; i < levels.length; i++) {
      if (levels[i] > levels[i - 1] + 1) skipped = `h${levels[i - 1]} → h${levels[i]}`;
    }
    out.skippedHeading = skipped;

    const canvases = [...document.querySelectorAll('canvas')];
    out.canvasTotal = canvases.length;
    out.canvasHidden = canvases.filter((c) => c.getAttribute('aria-hidden') === 'true').length;

    // Every Decode must expose its real string to assistive tech.
    out.decodes = [...document.querySelectorAll('[data-decode]')].map((d) => ({
      text: d.dataset.decodeText,
      exposed: d.querySelector('[data-decode-glyphs]')?.getAttribute('aria-hidden') === 'true',
    }));

    // --fg-ghost is below text-contrast minimums by design, so it may only ever
    // appear on decorative elements.
    const ghostFg = getComputedStyle(document.documentElement)
      .getPropertyValue('--fg-ghost')
      .trim();
    out.ghostOnVisible = [...document.querySelectorAll('*')].filter((el) => {
      if (el.closest('[aria-hidden="true"]')) return false;
      const c = getComputedStyle(el).color;
      return c === ghostFg && (el.textContent ?? '').trim().length > 0;
    }).length;

    return out;
  });

  if (route === '/nope' || route === '/' || route === '/resume') {
    inv.h1Count === 1 ? pass(`exactly one <h1>`) : fail(`${inv.h1Count} <h1> elements (want 1)`);
  }
  inv.skippedHeading ? fail(`skipped heading level: ${inv.skippedHeading}`) : pass('no skipped heading levels');
  inv.canvasTotal === inv.canvasHidden
    ? pass(`all ${inv.canvasTotal} canvas element(s) aria-hidden`)
    : fail(`${inv.canvasTotal - inv.canvasHidden} canvas element(s) not aria-hidden`);

  const badDecode = inv.decodes.filter((d) => !d.exposed);
  badDecode.length === 0
    ? pass(`all ${inv.decodes.length} Decode(s) expose true text`)
    : fail(`${badDecode.length} Decode(s) do not hide their glyph layer`);

  inv.ghostOnVisible === 0
    ? pass('--fg-ghost used only on decorative elements')
    : fail(`--fg-ghost on ${inv.ghostOnVisible} visible text element(s)`);

  // ---- keyboard ------------------------------------------------------------
  const kb = await page.evaluate(() => {
    const focusables = [
      ...document.querySelectorAll(
        'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
      ),
    ];
    return { count: focusables.length, firstIsSkip: focusables[0]?.classList.contains('skip-link') };
  });
  pass(`${kb.count} focusable element(s)`);
  if (route === '/') {
    kb.firstIsSkip ? pass('skip-link is the first tab stop') : fail('skip-link is not first tab stop');
  }

  await page.close();
}

// ---- reduced motion ---------------------------------------------------------
console.log('\n─── reduced motion ───');
{
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  const requested = [];
  page.on('request', (r) => requested.push(r.url()));
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);

  const state = await page.evaluate(() => ({
    loaderGone: !document.querySelector('[data-loader]'),
    ready: document.documentElement.hasAttribute('data-loaded'),
    marqueePlay: getComputedStyle(document.querySelector('[class*="track"]')).animationName,
  }));

  state.loaderGone ? pass('loader never renders') : fail('loader still present');
  state.ready ? pass('ready flag set (page revealed)') : fail('page never revealed');
  requested.some((u) => u.includes('lenis'))
    ? fail('lenis was fetched under reduced motion')
    : pass('lenis never fetched');
  state.marqueePlay === 'none'
    ? pass('marquee animation disabled')
    : fail(`marquee still animating (${state.marqueePlay})`);

  await page.close();
}

await browser.close();
console.log(`\n${failures === 0 ? '✓ all accessibility checks passed' : `✗ ${failures} failure(s)`}`);
process.exit(failures ? 1 : 0);

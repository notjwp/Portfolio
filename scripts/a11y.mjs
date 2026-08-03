/**
 * Accessibility audit: axe-core plus the invariants this site specifically
 * depends on, which no generic tool knows to check.
 *
 *   npx astro dev --background
 *   npm run a11y
 *
 * Exits non-zero on any axe violation or failed invariant.
 */
import { chromium, devices } from 'playwright';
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

// ---- mobile -----------------------------------------------------------------
/**
 * A real mobile context, not a narrow desktop window. `npm run shot -- 390`
 * passed this whole time while the site was genuinely broken on a phone,
 * because it only ever checked for horizontal document overflow — and there
 * never was any. These are the four things that were actually wrong.
 *
 * 320px deliberately: it is the narrowest phone still in use and the width at
 * which the table columns collapsed worst.
 */
console.log('\n─── mobile (iPhone, 320 + 390) ───');
for (const [width, route] of [
  [320, '/'],
  [390, '/'],
  // /resume and /404 have their own shells rather than Base.astro, which is
  // exactly why their links were missed by the first tap-target pass.
  [390, '/resume'],
  [390, '/nope'],
]) {
  const onHome = route === '/';
  const context = await browser.newContext({
    ...devices['iPhone 13'],
    viewport: { width, height: 664 },
    screen: { width, height: 664 },
    reducedMotion: 'no-preference',
  });
  const page = await context.newPage();
  await page.goto(base + route, { waitUntil: 'networkidle' });
  await page
    .waitForFunction(() => document.documentElement.hasAttribute('data-loaded'), null, {
      timeout: 20000,
    })
    .catch(() => {});
  // Fire the reveal observers so nothing is measured in its hidden state.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 300) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 25));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  await page.waitForTimeout(900);

  const m = await page.evaluate(() => {
    const lineCount = (el) =>
      Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
    const bar = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return { blend: 'n/a', bg: 'n/a' };
      const cs = getComputedStyle(el);
      return { blend: cs.mixBlendMode, bg: cs.backgroundColor };
    };
    /**
     * The defect was never "text wraps" — a long stack list has to wrap
     * somewhere. It was text wrapping inside a *narrow column*: at 320px the
     * project index gave the stack a 137px cell and five right-aligned lines,
     * each starting at a different x.
     *
     * So the invariant is about the width the wrap happens in. Any cell that
     * wraps must have essentially the whole content width to do it in.
     */
    const cramped = [];
    let worstWrap = 0;
    const tableW = (el) => el.closest('table').getBoundingClientRect().width;
    for (const cell of document.querySelectorAll('table .cell')) {
      const lines = lineCount(cell);
      worstWrap = Math.max(worstWrap, lines);
      if (lines < 2) continue;
      const td = cell.closest('td');
      const share = td.getBoundingClientRect().width / tableW(td);
      if (share < 0.8) {
        cramped.push(
          `"${cell.textContent.trim().slice(0, 22)}" ${lines} lines in ${Math.round(share * 100)}% of the width`,
        );
      }
    }
    return {
      cramped,
      overflow: Math.max(
        document.documentElement.scrollWidth - document.documentElement.clientWidth,
        document.body.scrollWidth - document.documentElement.clientWidth,
      ),
      worstWrap,
      hud: bar('.hud'),
      footerBar: bar('.bar'),
      bodyPx: parseFloat(getComputedStyle(document.body).fontSize),
    };
  });

  // Effective hit area, probed with elementFromPoint — a bounding-rect check
  // cannot see the ::before hit-area expansion the links use, and would report
  // a false failure on every one of them.
  const smallTargets = await page.evaluate(async () => {
    const bad = [];
    for (const el of document.querySelectorAll('a, button')) {
      el.scrollIntoView({ block: 'center' });
      await new Promise((r) => setTimeout(r, 10));
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      // The skip-link is positioned off-screen until focused.
      if (el.className && String(el.className).includes('skip')) continue;
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const owns = (y) => {
        const hit = document.elementFromPoint(cx, y);
        return hit === el || el.contains(hit) || hit?.closest('a,button') === el;
      };
      let h = 1;
      while (h < 44 && owns(cy - h / 2) && owns(cy + h / 2)) h += 2;
      if (h < 36) bad.push(`${(el.textContent || '').trim().slice(0, 18)} (${h}px)`);
    }
    return bad;
  });

  console.log(`  ${route} @ ${width}px`);
  m.overflow <= 0
    ? pass(`no horizontal overflow`)
    : fail(`${m.overflow}px horizontal overflow at ${width}px`);
  if (onHome) {
    m.cramped.length === 0
      ? pass(`no table cell wraps inside a narrow column (worst wrap ${m.worstWrap} lines)`)
      : fail(`cramped table cell(s) at ${width}px: ${m.cramped.join('; ')}`);
    for (const [name, b] of [
      ['HUD', m.hud],
      ['footer bar', m.footerBar],
    ]) {
      b.blend === 'normal' && !/rgba\(0, 0, 0, 0\)|transparent/.test(b.bg)
        ? pass(`${name} is opaque (page text cannot show through it)`)
        : fail(`${name} is see-through on mobile: blend=${b.blend} bg=${b.bg}`);
    }
  }
  m.bodyPx >= 15
    ? pass(`body copy is ${m.bodyPx}px`)
    : fail(`body copy is only ${m.bodyPx}px — too small to read on a phone`);
  smallTargets.length === 0
    ? pass('every link has a ≥36px effective hit area')
    : fail(`${smallTargets.length} tap target(s) under 36px: ${smallTargets.join(', ')}`);

  await context.close();
}

await browser.close();
console.log(`\n${failures === 0 ? '✓ all accessibility checks passed' : `✗ ${failures} failure(s)`}`);
process.exit(failures ? 1 : 0);

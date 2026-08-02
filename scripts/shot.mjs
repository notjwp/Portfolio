/**
 * Screenshot the running dev server at one or more widths.
 *
 * The bundled Playwright MCP server is pinned to the `chrome` channel, which
 * needs an Administrator install on this machine. This drives the Chromium
 * that `npx playwright install chromium` puts in the user cache instead.
 *
 *   npm run shot                          # 1440 + 768 + 390, path "/"
 *   npm run shot -- /resume 1440          # one path, one width
 *   npm run shot -- / 1440 --full         # full-page rather than viewport
 *   npm run shot -- / 1440 --motion=reduce
 *
 * Writes PNGs to .shots/ (git-ignored) and prints any console errors, which
 * is usually the more valuable half of the output.
 */
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const args = process.argv.slice(2);
const flags = args.filter((a) => a.startsWith('--'));
const positional = args.filter((a) => !a.startsWith('--'));

/* Numeric positionals are widths; the first non-numeric one is the path.
   Order-independent, and it means the common case needs no path argument —
   which matters because Git Bash rewrites a bare "/" into a Windows path. */
const widths = positional.filter((a) => /^\d+$/.test(a)).map(Number);
const path = positional.find((a) => !/^\d+$/.test(a)) ?? '/';
const sizes = widths.length ? widths : [1440, 768, 390];

const fullPage = flags.includes('--full');
const reduceMotion = flags.some((f) => f === '--motion=reduce');
const base = process.env.BASE_URL ?? 'http://localhost:3000';
const outDir = '.shots';

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();
let failed = false;

for (const width of sizes) {
  const context = await browser.newContext({
    viewport: { width, height: Math.round(width * 0.68) },
    deviceScaleFactor: 2,
    reducedMotion: reduceMotion ? 'reduce' : 'no-preference',
  });
  const page = await context.newPage();

  const problems = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(`${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));

  await page.goto(base + path, { waitUntil: 'networkidle' });
  // Let entrance animations settle before capturing.
  await page.waitForTimeout(reduceMotion ? 300 : 2200);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );

  const slug = path.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') || 'home';
  const suffix = reduceMotion ? '-reduced' : '';
  const file = `${outDir}/${slug}-${width}${suffix}.png`;
  await page.screenshot({ path: file, fullPage });

  const overflowNote = overflow > 0 ? `  ⚠ HORIZONTAL OVERFLOW +${overflow}px` : '';
  console.log(`${file}${overflowNote}`);
  if (overflow > 0) failed = true;

  if (problems.length) {
    failed = true;
    for (const p of problems) console.log(`   ${p}`);
  }

  await context.close();
}

await browser.close();
process.exit(failed ? 1 : 0);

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
const rawPath = positional.find((a) => !/^\d+$/.test(a)) ?? '/';
/**
 * Git Bash rewrites any argument that looks like a POSIX path — `/resume`
 * arrives as `C:/Program Files/Git/resume`. Pass paths WITHOUT the leading
 * slash (`npm run shot -- resume 1440`) and they are normalised here; a
 * mangled absolute path is salvaged by taking its last segment.
 */
const path = rawPath.startsWith('/')
  ? rawPath
  : `/${rawPath.replace(/^.*[/\\]/, '')}`;
const sizes = widths.length ? widths : [1440, 768, 390];

const fullPage = flags.includes('--full');
const reduceMotion = flags.some((f) => f === '--motion=reduce');
/** --scroll=1200 — scroll before capturing, to verify scroll-triggered state. */
const scrollTo = Number(flags.find((f) => f.startsWith('--scroll='))?.split('=')[1] ?? 0);
/** --wait=700 — override the settle delay, to catch a transient state. */
const waitFlag = flags.find((f) => f.startsWith('--wait='))?.split('=')[1];
const waitMs = waitFlag === undefined ? undefined : Number(waitFlag);
const base = process.env.BASE_URL ?? 'http://localhost:3000';
const outDir = '.shots';

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();
let failed = false;

for (const width of sizes) {
  const context = await browser.newContext({
    // Realistic device heights. Deriving height from width produced absurdly
    // short viewports (390x265), which made fixed bars look like they were
    // colliding with content when they were not.
    viewport: {
      width,
      height: width < 500 ? 844 : width < 900 ? 1024 : Math.round(width * 0.62),
    },
    deviceScaleFactor: 2,
    reducedMotion: reduceMotion ? 'reduce' : 'no-preference',
  });
  const page = await context.newPage();

  const problems = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(`${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));

  // The site must make zero third-party requests: fonts are self-hosted and
  // there is no CDN, analytics or embed anywhere. Anything off-origin is a bug.
  const baseOrigin = new URL(base).origin;
  page.on('request', (r) => {
    const origin = new URL(r.url()).origin;
    if (origin !== baseOrigin && !r.url().startsWith('data:')) {
      problems.push(`third-party request: ${r.url()}`);
    }
  });

  await page.goto(base + path, { waitUntil: 'networkidle' });

  if (fullPage) {
    // Reveal observers do not attach until the loader clears (lib/client/ready),
    // so pre-scrolling before that scrolls past everything while nothing is
    // listening — and the page photographs blank. Wait for the flag first.
    await page
      .waitForFunction(() => document.documentElement.hasAttribute('data-loaded'), null, {
        timeout: 8000,
      })
      .catch(() => console.log('   (no data-loaded flag — continuing)'));

    // A full-page screenshot captures below-fold content WITHOUT scrolling, so
    // IntersectionObservers never fire and every scroll-revealed element is
    // photographed in its hidden state. Walk the page first to trigger them,
    // then return to the top.
    await page.evaluate(async () => {
      const step = window.innerHeight * 0.8;
      for (let y = 0; y < document.body.scrollHeight; y += step) {
        window.scrollTo({ top: y, behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 60));
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  }

  if (scrollTo) {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), scrollTo);
  }

  // Let entrance animations settle before capturing — or override with
  // --wait=700 to catch a transient state like the loading sequence.
  await page.waitForTimeout(waitMs ?? (reduceMotion ? 300 : 2200));

  // Both, deliberately: `overflow-x: clip` on <html> clamps
  // documentElement.scrollWidth to the viewport, so it silently reports zero
  // while content really is overflowing. body.scrollWidth still sees it.
  const overflow = await page.evaluate(() =>
    Math.max(
      document.documentElement.scrollWidth - window.innerWidth,
      document.body.scrollWidth - window.innerWidth,
    ),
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

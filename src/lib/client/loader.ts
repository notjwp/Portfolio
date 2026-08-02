import { GLYPH_H, textToDots } from '../dotfont';
import { markReady } from './ready';

/**
 * The loading sequence: a grid of tokens that resolves into the wordmark, then
 * wipes away.
 *
 * It uses the same 5×7 glyph system as the footer wordmark, which is what
 * makes it feel authored rather than a stock spinner bolted on. Drawn to a
 * single canvas rather than a few thousand DOM cells — same picture, none of
 * the layout cost.
 *
 * It never blocks content: the page is fully rendered behind it, so this
 * cannot affect LCP.
 */
const HOLD_KEY = 'jwp:seen';

/**
 * 900, not 600. At 600 the count raced from 0 to 100 faster than it could be
 * read, which wastes the one beat the sequence has. This is the main lever if
 * LCP needs shortening later — see the note in the plan.
 */
const FILL_MS = 900; // tokens sweep in on a diagonal, driven by the counter
const RESOLVE_MS = 620; // wordmark emerges out of the noise
const HOLD_MS = 180;
const CELL_W = 78;
const CELL_H = 17;
const TOKEN = 'LOADING';

const root = document.querySelector<HTMLElement>('[data-loader]');
const canvas = document.querySelector<HTMLCanvasElement>('[data-loader-canvas]');

function finish(el: HTMLElement): void {
  el.setAttribute('data-loader-done', '');
  try {
    sessionStorage.setItem(HOLD_KEY, '1');
  } catch {
    /* private mode — replaying the loader is harmless */
  }
  markReady();
  el.addEventListener('transitionend', () => el.remove(), { once: true });
  // Belt and braces: if the transition never fires, do not strand an overlay.
  setTimeout(() => el.remove(), 1200);
}

function seen(): boolean {
  try {
    return sessionStorage.getItem(HOLD_KEY) === '1';
  } catch {
    return false;
  }
}

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Every branch below must reach `markReady()`. The rest of the site waits on
 * that signal, so a path that exits without it leaves the page permanently
 * un-revealed — including this outer `else`, which fires only if the loader
 * markup is somehow absent.
 */
if (!root || !canvas) {
  markReady();
} else {
  if (reduced || seen()) {
    root.remove();
    markReady();
  } else {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      root.remove();
      markReady();
    } else {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      const cols = Math.ceil(w / CELL_W);
      const rows = Math.ceil(h / CELL_H);

      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Seeded so the composition is identical on every reload — a different
      // loader each visit reads as noise rather than authorship.
      let s = 0x9e37;
      const rnd = () => {
        s ^= s << 13;
        s ^= s >>> 17;
        s ^= s << 5;
        s >>>= 0;
        return s / 0x100000000;
      };
      /**
       * The point in the 0→100% fill at which each cell flips from black to
       * white. Uniform and seeded, so the order is scattered but identical on
       * every reload — the randomness IS the reveal, which is why the old
       * diagonal wave was removed rather than layered on top of it.
       */
      const flipAt = Array.from({ length: rows * cols }, () => rnd());

      /**
       * The wordmark mask, centred on the grid.
       *
       * Cells are wide and short (a token of text, not a pixel), so scaling X
       * and Y by the same factor squashes the glyphs by the cell's ~4.6:1
       * aspect and the wordmark reads as a horizontal bar rather than letters.
       * scaleY compensates so one dot stays roughly square on screen.
       */
      const dots = textToDots('JWP');
      const dotCols = dots[0].length;
      const scaleX = Math.max(1, Math.floor((cols * 0.72) / dotCols));
      const scaleY = Math.max(1, Math.round((scaleX * CELL_W) / CELL_H));
      const maskW = dotCols * scaleX;
      const maskH = GLYPH_H * scaleY;
      const maskX = Math.floor((cols - maskW) / 2);
      const maskY = Math.floor((rows - maskH) / 2);

      const inMask = (c: number, r: number): boolean => {
        const dc = Math.floor((c - maskX) / scaleX);
        const dr = Math.floor((r - maskY) / scaleY);
        if (dc < 0 || dr < 0 || dc >= dotCols || dr >= GLYPH_H) return false;
        return dots[dr][dc];
      };

      const paper = getComputedStyle(document.documentElement)
        .getPropertyValue('--paper')
        .trim();
      const ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim();

      ctx.font = `11px ${getComputedStyle(document.body).fontFamily}`;
      ctx.textBaseline = 'middle';

      const countEl = document.querySelector<HTMLElement>('[data-loader-count]');

      /**
       * The count is honest, not decorative. Departure Mono is
       * `font-display: block`, so every label on the page is genuinely
       * invisible until it arrives — reaching 100% before then would be a lie
       * the user can see. Hold at 92 until the font resolves.
       */
      let fontsReady = false;
      void document.fonts.ready.then(() => {
        fontsReady = true;
      });

      const start = performance.now();
      let fillCompletedAt = 0;

      const render = (now: number) => {
        const t = now - start;
        const raw = Math.min(1, t / FILL_MS);
        const fill = fontsReady ? raw : Math.min(raw, 0.92);

        if (countEl) countEl.textContent = String(Math.round(fill * 100));

        // The resolve phase begins when the fill *actually* completes, not on a
        // fixed timer — otherwise a slow font desyncs the wordmark from the grid.
        if (fill >= 1 && fillCompletedAt === 0) fillCompletedAt = now;
        const resolve =
          fillCompletedAt === 0 ? 0 : Math.min(1, (now - fillCompletedAt) / RESOLVE_MS);

        ctx.clearRect(0, 0, w, h);

        /**
         * Every cell draws on every frame — there is no wavefront to hide
         * behind. The field starts entirely black with white tokens, and each
         * cell flips to white the moment `fill` passes its own threshold.
         *
         * Flips are instant, never eased. Easing two thousand of them would
         * blur the whole grid into a grey wash and lose the granular,
         * mechanical read that makes it work.
         */
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = c * CELL_W;
            const y = r * CELL_H;
            const i = r * cols + c;
            const lit = inMask(c, r);
            const flipped = fill > flipAt[i];

            // As `resolve` runs, mask cells snap solid and the rest recede.
            // The falloff has to be steep — at anything gentler the wordmark
            // competes with the noise instead of emerging from it.
            const isBlock = lit && resolve > 0.12;
            const dim = resolve * (lit ? 0 : 0.94);

            if (isBlock) {
              ctx.globalAlpha = 1;
              ctx.fillStyle = paper;
              ctx.fillRect(x, y, CELL_W - 2, CELL_H - 2);
              continue; // wordmark cells carry no token text
            }

            ctx.globalAlpha = 1 - dim;

            if (flipped) {
              ctx.fillStyle = paper;
              ctx.fillRect(x, y, CELL_W - 2, CELL_H - 2);
            }

            // Ink on a flipped (white) cell, paper on the black ground.
            ctx.fillStyle = flipped ? ink : paper;
            ctx.fillText(TOKEN, x + 3, y + CELL_H / 2 - 1);
          }
        }

        ctx.globalAlpha = 1;

        // Measured from actual fill completion, not from start. A time-based
        // end would cut the wordmark short — or skip it entirely — whenever the
        // font made the fill hold at 92.
        const done = fillCompletedAt !== 0 && now - fillCompletedAt >= RESOLVE_MS + HOLD_MS;

        if (done) finish(root);
        else requestAnimationFrame(render);
      };

      requestAnimationFrame(render);
    }
  }
}

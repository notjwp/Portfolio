import { GLYPH_H, textToDots } from '../dotfont';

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

const FILL_MS = 600; // tokens sweep in on a diagonal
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
  window.dispatchEvent(new CustomEvent('jwp:loaded'));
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

if (root && canvas) {
  if (reduced || seen()) {
    root.remove();
    window.dispatchEvent(new CustomEvent('jwp:loaded'));
  } else {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      root.remove();
      window.dispatchEvent(new CustomEvent('jwp:loaded'));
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
      const inverted = Array.from({ length: rows * cols }, () => rnd() < 0.42);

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

      const start = performance.now();

      const render = (now: number) => {
        const t = now - start;
        const fill = Math.min(1, t / FILL_MS);
        const resolve = Math.min(1, Math.max(0, (t - FILL_MS) / RESOLVE_MS));

        ctx.clearRect(0, 0, w, h);

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            // Diagonal wave: cells arrive top-left first.
            const wave = (c / cols + r / rows) / 2;
            if (wave > fill) continue;

            const x = c * CELL_W;
            const y = r * CELL_H;
            const i = r * cols + c;
            const lit = inMask(c, r);

            // As `resolve` runs, mask cells snap solid and the rest recede.
            // The falloff has to be steep — at anything gentler the wordmark
            // competes with the noise instead of emerging from it.
            const isBlock = lit && resolve > 0.12;
            const dim = resolve * (lit ? 0 : 0.94);

            if (isBlock || inverted[i]) {
              ctx.globalAlpha = isBlock ? 1 : 1 - dim;
              ctx.fillStyle = paper;
              ctx.fillRect(x, y, CELL_W - 2, CELL_H - 2);
            }

            if (!isBlock) {
              ctx.globalAlpha = 1 - dim;
              ctx.fillStyle = inverted[i] ? ink : paper;
              ctx.fillText(TOKEN, x + 3, y + CELL_H / 2 - 1);
            }
          }
        }

        ctx.globalAlpha = 1;

        if (t < FILL_MS + RESOLVE_MS + HOLD_MS) {
          requestAnimationFrame(render);
        } else {
          finish(root);
        }
      };

      requestAnimationFrame(render);
    }
  }
}

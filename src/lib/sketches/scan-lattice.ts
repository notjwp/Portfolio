import { ASCII_GLYPHS } from '../scramble';
import type { SketchEnv, SketchInstance } from '../client/canvas';
import { SENTINEL_SOURCE, SOURCE_HITS, type SourceHit } from './sentinel-source';

/**
 * The Sentinel — static analysis, made literal.
 *
 * Real Python fills the canvas: an `ast.NodeVisitor` that flags calls handing
 * user input to the interpreter. A bar sweeps down it like an analyser reading
 * the file, and the risky tokens it passes latch as findings — those marks land
 * on genuine occurrences of `eval`, `exec`, `shell=…`, not on random cells.
 *
 * Moving the cursor over the source scrambles the characters beneath it.
 */
/**
 * Type size is fitted to the canvas, not fixed.
 *
 * At 11px a 72-column file needs ~475px. The desktop canvas has it; a 320px
 * phone gives the canvas 288px, which showed barely 40 columns and chopped
 * every line mid-token against a hard edge — it read as a broken viewport
 * rather than as code being audited.
 */
const MAX_COLS = 74; // the widest line in sentinel-source, plus a little air
const FONT_MAX = 11;
/** Departure Mono is a bitmap face drawn for ~11px; below 7 it turns to mush. */
const FONT_MIN = 7;
const LINE_RATIO = 1.36;
const PAD_X = 10;

const CYCLE = 6; // seconds for a full sweep
const SCRAMBLE_R = 110; // deliberately wider than the 44px cursor disc
const SCRAMBLE_MS = 80; // re-roll bucket — per-frame churn reads as static

/** Deterministic per-character noise. Integer-only, so it is stable anywhere. */
function noise(a: number, b: number): number {
  let x = (Math.imul(a, 0x9e3779b1) + Math.imul(b, 0x85ebca6b)) | 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

export function createScanLattice(): SketchInstance {
  let font = 'monospace';
  let charW = 0;
  let lineH = 15;
  /** Cleared until the webfont has actually arrived — see the measure below. */
  let measured = false;
  let fontsReady = false;
  let rows = 0;

  void document.fonts?.ready.then(() => {
    fontsReady = true;
    measured = false; // force a re-measure against the real face
  });

  /** Hits on a given line, resolved once. */
  const hitsByLine = new Map<number, SourceHit[]>();
  for (const hit of SOURCE_HITS) {
    const list = hitsByLine.get(hit.line) ?? [];
    list.push(hit);
    hitsByLine.set(hit.line, list);
  }

  return {
    resize(env: SketchEnv) {
      // 0.6em is Departure Mono's advance. Only used to *choose* a size — the
      // column count still comes from a real measureText below, so an
      // inaccurate guess here costs nothing.
      const fit = (env.w - PAD_X * 2) / (MAX_COLS * 0.6);
      const fontPx = Math.max(FONT_MIN, Math.min(FONT_MAX, fit));
      lineH = Math.max(9, Math.round(fontPx * LINE_RATIO));

      font = `${fontPx}px ${getComputedStyle(document.body).fontFamily}`;
      measured = false;
      rows = Math.ceil(env.h / lineH) + 1;
    },

    draw(ctx, env) {
      ctx.clearRect(0, 0, env.w, env.h);

      ctx.font = font;
      ctx.textBaseline = 'top';

      /**
       * Measured, never assumed — and re-measured once the webfont lands.
       * `resize()` can run before Departure Mono has loaded, and a width taken
       * from the fallback would be baked in permanently, shearing every line.
       */
      if (!measured) {
        charW = ctx.measureText('M').width;
        measured = fontsReady;
      }
      if (charW <= 0) return;

      const phase = (env.t % CYCLE) / CYCLE;
      const barY = phase * env.h;
      const tail = CYCLE - (env.t % CYCLE);
      const cycleAlpha = tail < 0.4 ? tail / 0.4 : 1;

      const bucket = Math.floor((env.t * 1000) / SCRAMBLE_MS);
      const px = env.pointer.x;
      const py = env.pointer.y;
      const cols = Math.ceil((env.w - PAD_X) / charW);

      for (let r = 0; r < rows; r++) {
        const y = r * lineH;
        // Wrap the source so a tall canvas reads as a longer file rather than
        // running out of code partway down.
        const srcLine = r % SENTINEL_SOURCE.length;
        let text = SENTINEL_SOURCE[srcLine].slice(0, cols);
        if (text.length === 0) continue;

        /**
         * Scramble in place and draw the line in ONE fillText. The face is
         * monospace, so substituting characters preserves the column grid —
         * which means there is no need to render character by character
         * (~44 draw calls a frame instead of ~3,600). The distance falloff
         * lives in *which* characters are replaced, not in their alpha.
         */
        if (env.pointer.active && Math.abs(y + lineH / 2 - py) < SCRAMBLE_R) {
          const chars = [...text];
          for (let c = 0; c < chars.length; c++) {
            if (chars[c] === ' ') continue; // keep indentation legible
            const cx = PAD_X + (c + 0.5) * charW;
            const d = Math.hypot(cx - px, y + lineH / 2 - py);
            if (d > SCRAMBLE_R) continue;
            // Soft edge: probability falls off with distance.
            const p = 1 - d / SCRAMBLE_R;
            if (noise(r * 997 + c, bucket) < p * 0.9) {
              chars[c] = ASCII_GLYPHS[Math.floor(noise(c * 31 + r, bucket + 7) * ASCII_GLYPHS.length)];
            }
          }
          text = chars.join('');
        }

        const nearBar = Math.abs(y - barY) < 20;
        ctx.globalAlpha = (nearBar ? 0.95 : 0.4) * cycleAlpha;
        ctx.fillStyle = env.fg;
        ctx.fillText(text, PAD_X, y);

        // Findings latch once the bar has passed their line.
        if (y >= barY) continue;
        for (const hit of hitsByLine.get(srcLine) ?? []) {
          if (hit.col + hit.len > text.length) continue;
          const x = PAD_X + hit.col * charW;
          const w = hit.len * charW;

          ctx.globalAlpha = cycleAlpha;
          ctx.fillStyle = env.fg;
          ctx.fillRect(x - 1, y - 1, w + 2, lineH - 2);
          // Knocked out of the block, so the token reads as marked, not hidden.
          ctx.fillStyle = env.bg;
          ctx.fillText(text.slice(hit.col, hit.col + hit.len), x, y);
        }
      }

      // The bar itself, last so it sits above everything.
      ctx.globalAlpha = cycleAlpha;
      ctx.fillStyle = env.fg;
      ctx.fillRect(0, barY - 1, env.w, 2);
      ctx.globalAlpha = 1;
    },
  };
}

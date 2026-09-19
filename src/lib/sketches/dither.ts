import type { SketchEnv, SketchInstance } from '../client/canvas';

/**
 * NOESIS — one-bit dither, twice.
 *
 * The agent's whole posture is a two-valued verdict before anything runs, so
 * its visuals are drawn in exactly two values: every cell is the page's ink or
 * its paper, decided by an 8×8 Bayer threshold, and nothing in between. No
 * alpha, no anti-aliasing — the grey a reader sees is the eye averaging dots.
 *
 * `createDitherField` fills the case's visual panel: a light drifting across
 * the field, brighter under the cursor. `createDitherGround` is the spread's
 * own ground — the fourth case cannot alternate ink/paper against the
 * Capabilities section that follows, so it gets a ground that is neither:
 * dense-light at its top edge (a hard cut from 03's flat ink), solid ink by the
 * time the copy and the section's foot arrive (a hard cut to paper below).
 */

/** 8×8 Bayer matrix, normalised to (0, 1). The canonical ordered dither. */
const BAYER: number[] = (() => {
  const m = [
    [0, 32, 8, 40, 2, 34, 10, 42],
    [48, 16, 56, 24, 50, 18, 58, 26],
    [12, 44, 4, 36, 14, 46, 6, 38],
    [60, 28, 52, 20, 62, 30, 54, 22],
    [3, 35, 11, 43, 1, 33, 9, 41],
    [51, 19, 59, 27, 49, 17, 57, 25],
    [15, 47, 7, 39, 13, 45, 5, 37],
    [63, 31, 55, 23, 61, 29, 53, 21],
  ];
  return m.flat().map((v) => (v + 0.5) / 64);
})();

/** Any CSS colour → RGB, via the browser's own parser. Called once per resize. */
function rgb(color: string): [number, number, number] {
  const probe = document.createElement('canvas');
  probe.width = probe.height = 1;
  const ctx = probe.getContext('2d');
  if (!ctx) return [0, 0, 0];
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}

type Field = (x: number, y: number, t: number, env: SketchEnv) => number;

/**
 * The shared renderer. The field is sampled once per cell into an offscreen
 * canvas at cell resolution, then scaled up with smoothing off, so a cell is a
 * square block of one colour — an ImageData write and one drawImage per frame,
 * where fillRect per cell would be tens of thousands of calls.
 */
function dithered(cell: number, field: Field): SketchInstance {
  let cols = 0;
  let rows = 0;
  let off: HTMLCanvasElement | null = null;
  let offCtx: CanvasRenderingContext2D | null = null;
  let image: ImageData | null = null;
  let fg: [number, number, number] = [253, 253, 253];
  let bg: [number, number, number] = [15, 15, 15];

  return {
    resize(env) {
      cols = Math.max(1, Math.ceil(env.w / cell));
      rows = Math.max(1, Math.ceil(env.h / cell));
      off = document.createElement('canvas');
      off.width = cols;
      off.height = rows;
      offCtx = off.getContext('2d');
      image = offCtx ? offCtx.createImageData(cols, rows) : null;
      fg = rgb(env.fg);
      bg = rgb(env.bg);
    },

    draw(ctx, env) {
      if (!off || !offCtx || !image) return;
      const px = image.data;
      let i = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          // Sample at the cell's centre, in CSS pixels, so the field and the
          // pointer speak the same units.
          const v = field((c + 0.5) * cell, (r + 0.5) * cell, env.t, env);
          const on = v > BAYER[(r & 7) * 8 + (c & 7)];
          const col = on ? fg : bg;
          px[i++] = col[0];
          px[i++] = col[1];
          px[i++] = col[2];
          px[i++] = 255;
        }
      }
      offCtx.putImageData(image, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, env.w, env.h);
      ctx.drawImage(off, 0, 0, cols, rows, 0, 0, cols * cell, rows * cell);
    },
  };
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** A soft light: 1 at the centre, 0 at `radius`, smooth in between. */
function glow(dx: number, dy: number, radius: number): number {
  const d = Math.hypot(dx, dy) / radius;
  if (d >= 1) return 0;
  const k = 1 - d;
  return k * k * (3 - 2 * k); // smoothstep, inverted
}

/**
 * The visual panel. One light on a slow Lissajous path, a second under the
 * cursor, over a faint floor so the field is never fully dark. The still frame
 * (reduced motion draws t = 4 once) lands the light mid-panel.
 */
export function createDitherField(): SketchInstance {
  return dithered(3, (x, y, t, env) => {
    const cx = env.w * (0.5 + 0.32 * Math.sin(t * 0.23));
    const cy = env.h * (0.5 + 0.28 * Math.sin(t * 0.17 + 1.3));
    const radius = Math.min(env.w, env.h) * 0.62;
    let v = 0.05 + 0.82 * glow(x - cx, y - cy, radius);
    if (env.pointer.active) {
      v += 0.8 * glow(x - env.pointer.x, y - env.pointer.y, radius * 0.45);
    }
    return clamp01(v);
  });
}

/**
 * The spread's ground. Light concentrated at the top-left, gone by ~60% of
 * the height and gone under the text column (the right 5 of 12 tracks), with
 * a slow breath so it is not a printed texture. No pointer: the canvas sits
 * under the content with pointer-events off, and a ground that reacts to the
 * cursor would compete with the panel that is meant to.
 */
export function createDitherGround(): SketchInstance {
  return dithered(4, (x, y, t, env) => {
    const breath = 1 + 0.05 * Math.sin(t * 0.4);
    const down = clamp01(1 - y / (env.h * 0.6));
    // Zero before the text column begins (8 of 12 tracks), not merely dimmer:
    // a floor here put dots behind the copy.
    const across = clamp01(1 - x / (env.w * 0.56));
    return clamp01(0.9 * breath * down * down * across);
  });
}

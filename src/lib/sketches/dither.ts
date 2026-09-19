import type { SketchEnv, SketchInstance } from '../client/canvas';

/**
 * NOESIS — one-bit dither, twice.
 *
 * The agent's whole posture is a two-valued verdict before anything runs, so
 * its visuals are drawn in exactly two values: every cell is the page's ink or
 * its paper, decided by an 8×8 Bayer threshold, and nothing in between. No
 * alpha, no anti-aliasing — the grey a reader sees is the eye averaging dots.
 *
 * `createDitherField` fills the case's visual panel: interfering ripples from
 * drifting sources, the cursor among them. `createDitherGround` is the spread's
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

/**
 * The visual panel: interference. Three wave sources drift slowly around the
 * frame and their ripples add, so the field is a moving moiré of rings and
 * fronts rather than one shape - and dithered to two colours, that is the
 * classic one-bit look. Many signals, one threshold, a verdict per cell: the
 * gate in a picture. The pointer is a fourth source.
 *
 * The still frame (reduced motion draws t = 4 once) is a fully-formed field.
 */
const WAVE_SOURCES = [
  { ax: 0.32, ay: 0.28, wx: 0.11, wy: 0.09, px: 0.0, py: 1.9 },
  { ax: 0.36, ay: 0.3, wx: 0.07, wy: 0.13, px: 2.1, py: 0.4 },
  { ax: 0.3, ay: 0.34, wx: 0.13, wy: 0.06, px: 4.0, py: 2.8 },
];

export function createDitherField(): SketchInstance {
  return dithered(3, (x, y, t, env) => {
    // Wavelength from the frame, so a phone panel and a desktop panel show the
    // same number of rings rather than the same pixels.
    const k = (Math.PI * 2) / (Math.min(env.w, env.h) * 0.2);
    let sum = 0;
    let n = 0;
    for (const s of WAVE_SOURCES) {
      const cx = env.w * (0.5 + s.ax * Math.sin(t * s.wx + s.px));
      const cy = env.h * (0.5 + s.ay * Math.sin(t * s.wy + s.py));
      sum += Math.sin(Math.hypot(x - cx, y - cy) * k - t * 1.1);
      n++;
    }
    if (env.pointer.active) {
      sum += 1.5 * Math.sin(Math.hypot(x - env.pointer.x, y - env.pointer.y) * k - t * 2.2);
      n++;
    }
    // A gentle S-curve pulls the mean toward the two ends, so bands read as
    // bands and the mid-grey speckle between them stays narrow.
    const m = sum / n;
    // Biased toward ink: the panel sits on a dark spread and should read as
    // light drawn on it, not a white panel with dark rings.
    return clamp01(0.42 + 0.5 * Math.tanh(1.7 * m));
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

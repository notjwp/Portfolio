import type { SketchEnv, SketchInstance } from '../client/canvas';

/**
 * Accessibility Keyboard — "Ripple Matrix".
 *
 * A key grid where each actuation radiates outward. Few inputs, wide effect —
 * which is precisely the project's thesis, so the motion argues the work's
 * point rather than decorating it.
 *
 * Idle, it emits ripples from the keys spelling a phrase in sequence, so the
 * grid appears to type itself.
 */
/**
 * 13x8, not 12x5. Keys are kept square, so with a 4:3 canvas a five-row grid
 * filled barely half the height and left an unbalanced empty band top and
 * bottom. A denser matrix fills the frame and still reads as a key field —
 * which is closer to the project anyway, since it is about scanning across a
 * matrix rather than typing on a laptop.
 */
const COLS = 13;
const ROWS = 8;
const GAP = 4;
const LIFE = 1.2; // seconds
const SPEED = 210; // px/sec wavefront
const BAND = 46; // annulus thickness
const MAX_RIPPLES = 6;
const IDLE_EVERY = 0.9;

interface Ripple {
  x: number;
  y: number;
  born: number;
}

export function createRippleMatrix(): SketchInstance {
  let kw = 0;
  let kh = 0;
  let originX = 0;
  let originY = 0;
  let ripples: Ripple[] = [];
  let nextIdle = 0;
  let idleStep = 0;

  /** Arbitrary key positions that read as a typed phrase rather than a sweep. */
  const phrase = [0, 5, 2, 9, 4, 11, 7, 1, 8, 3];

  const centre = (col: number, row: number) => ({
    x: originX + col * kw + kw / 2,
    y: originY + row * kh + kh / 2,
  });

  return {
    resize(env: SketchEnv) {
      kw = env.w / COLS;
      kh = Math.min(kw, env.h / ROWS);
      originX = 0;
      originY = (env.h - kh * ROWS) / 2;
      ripples = [];
      nextIdle = 0;
      /**
       * Reset too. ResizeObserver fires more than once (mount, then layout
       * settle), and leaving this stale meant the second still-frame draw no
       * longer took the "first emission" branch below — so reduced motion
       * rendered a single lit key at the origin instead of a wavefront.
       */
      idleStep = 0;
    },

    draw(ctx, env) {
      ctx.clearRect(0, 0, env.w, env.h);

      // Idle emitter — the grid typing itself.
      if (env.t >= nextIdle) {
        nextIdle = env.t + IDLE_EVERY;
        const col = phrase[idleStep % phrase.length];
        const row = (idleStep * 2) % ROWS;
        const first = idleStep === 0;
        idleStep++;
        const c = centre(col, row);
        /**
         * The first ripple is backdated so it is already mid-expansion. Under
         * reduced motion only one frame is ever drawn, and a ripple at age zero
         * is a single lit key rather than a legible wavefront — the still frame
         * has to read as the idea. It also removes a dead beat at the start of
         * the animated version.
         */
        ripples.push({ x: c.x, y: c.y, born: first ? env.t - 0.45 : env.t });
      }

      if (env.pointer.active) {
        const col = Math.floor((env.pointer.x - originX) / kw);
        const row = Math.floor((env.pointer.y - originY) / kh);
        if (col >= 0 && col < COLS && row >= 0 && row < ROWS) {
          const last = ripples[ripples.length - 1];
          const c = centre(col, row);
          // One ripple per key entry, not one per pointer event.
          if (!last || last.x !== c.x || last.y !== c.y || env.t - last.born > 0.25) {
            ripples.push({ x: c.x, y: c.y, born: env.t });
          }
        }
      }

      ripples = ripples.filter((r) => env.t - r.born < LIFE);
      if (ripples.length > MAX_RIPPLES) ripples = ripples.slice(-MAX_RIPPLES);

      ctx.lineWidth = 1;

      for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
          const x = originX + col * kw;
          const y = originY + row * kh;
          const c = centre(col, row);

          // A key's fill is the strongest wavefront currently passing it.
          let fill = 0;
          for (const r of ripples) {
            const age = env.t - r.born;
            const front = age * SPEED;
            const d = Math.hypot(c.x - r.x, c.y - r.y);
            const band = 1 - Math.min(1, Math.abs(d - front) / BAND);
            if (band <= 0) continue;
            fill = Math.max(fill, band * (1 - age / LIFE));
          }

          ctx.strokeStyle = env.fg;
          ctx.globalAlpha = 0.34;
          ctx.strokeRect(x + GAP / 2, y + GAP / 2, kw - GAP, kh - GAP);

          if (fill > 0.01) {
            ctx.globalAlpha = fill;
            ctx.fillStyle = env.fg;
            ctx.fillRect(x + GAP / 2, y + GAP / 2, kw - GAP, kh - GAP);
          }
        }
      }

      ctx.globalAlpha = 1;
    },
  };
}

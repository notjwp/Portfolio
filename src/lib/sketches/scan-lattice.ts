import { makeRandom, type SketchEnv, type SketchInstance } from '../client/canvas';

/**
 * The Sentinel — "Scan Lattice".
 *
 * Static analysis as a picture: a bar sweeps down a field of code-like rows,
 * and a few cells latch as findings behind it.
 *
 * The per-row density shaping matters more than it looks. Uniform noise reads
 * as static; varying run length and indentation per row is what makes it read
 * as *code*.
 */
const CELL_W = 9;
const CELL_H = 15;
const CYCLE = 6; // seconds for a full sweep
const FINDING_RATE = 0.03;

interface Cell {
  filled: boolean;
  finding: boolean;
}

export function createScanLattice(): SketchInstance {
  let cols = 0;
  let rows = 0;
  let grid: Cell[] = [];

  return {
    resize(env: SketchEnv) {
      const rnd = makeRandom(0x5e07);
      cols = Math.max(1, Math.floor(env.w / CELL_W));
      rows = Math.max(1, Math.floor(env.h / CELL_H));
      grid = new Array(cols * rows);

      for (let r = 0; r < rows; r++) {
        // Each row gets an indent and a run length, like a line of source.
        const indent = Math.floor(rnd() * 4) * 2;
        const len = Math.floor(cols * (0.25 + rnd() * 0.6));
        for (let c = 0; c < cols; c++) {
          const inRun = c >= indent && c < indent + len;
          // Gaps inside the run stand in for spaces between tokens.
          const filled = inRun && rnd() > 0.22;
          grid[r * cols + c] = { filled, finding: filled && rnd() < FINDING_RATE };
        }
      }
    },

    draw(ctx, env) {
      ctx.clearRect(0, 0, env.w, env.h);

      const phase = (env.t % CYCLE) / CYCLE;
      const barY = phase * env.h;

      // Fade the last 400ms of the cycle so the wrap does not flicker.
      const tail = CYCLE - (env.t % CYCLE);
      const cycleAlpha = tail < 0.4 ? tail / 0.4 : 1;

      ctx.fillStyle = env.fg;

      for (let r = 0; r < rows; r++) {
        const y = r * CELL_H;
        const passed = y < barY;
        const nearBar = Math.abs(y - barY) < 20;

        for (let c = 0; c < cols; c++) {
          const cell = grid[r * cols + c];
          if (!cell.filled) continue;

          const latched = cell.finding && passed;
          ctx.globalAlpha = latched ? 1 * cycleAlpha : (nearBar ? 0.95 : 0.4) * cycleAlpha;
          ctx.fillRect(c * CELL_W, y, CELL_W - 2, CELL_H - 4);
        }
      }

      // Vertical rules joining findings down their column — the visual claim
      // that these are related, not isolated hits.
      ctx.globalAlpha = 0.5 * cycleAlpha;
      ctx.strokeStyle = env.fg;
      ctx.lineWidth = 1;
      for (let c = 0; c < cols; c++) {
        let prevY = -1;
        for (let r = 0; r < rows; r++) {
          const cell = grid[r * cols + c];
          const y = r * CELL_H;
          if (!cell.finding || y >= barY) continue;
          if (prevY >= 0) {
            ctx.beginPath();
            ctx.moveTo(c * CELL_W + 1, prevY + CELL_H - 4);
            ctx.lineTo(c * CELL_W + 1, y);
            ctx.stroke();
          }
          prevY = y;
        }
      }

      // The bar itself, last so it sits above everything.
      ctx.globalAlpha = cycleAlpha;
      ctx.fillRect(0, barY - 1, env.w, 2);
      ctx.globalAlpha = 1;
    },
  };
}

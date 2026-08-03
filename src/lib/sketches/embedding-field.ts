import { makeRandom, type SketchEnv, type SketchInstance } from '../client/canvas';

/**
 * Multilingual RAG Platform — "Embedding Field".
 *
 * An even field of points across the whole canvas, with nearest-neighbour edges
 * drawing only near the cursor: retrieval, made visible.
 *
 * Seeded, so the composition is identical on every reload. A different picture
 * each visit reads as noise rather than authorship.
 */
/** ~360, not 180: spread over the full area rather than four dense knots, the
 *  old count read as sparse dust. Resolved to a grid, so the real total is the
 *  nearest product of whole rows and columns. */
const TARGET = 360;
const RADIUS = 150;
const MAX_EDGES = 6;
/** At an even density a 150px radius holds roughly 50 nodes, and the edge pass
 *  is pairwise over that set. Clamping keeps a very large canvas from turning
 *  an O(n²) inner loop into a frame-rate problem. */
const MAX_NEAR = 60;

interface Node {
  x: number;
  y: number;
  hx: number;
  hy: number;
}

export function createEmbeddingField(): SketchInstance {
  let nodes: Node[] = [];

  return {
    resize(env: SketchEnv) {
      const rnd = makeRandom(0x51ed);

      /**
       * Stratified placement: one node per grid cell, jittered inside it.
       *
       * NOT `rnd() * w` — plain uniform sampling clumps visibly and leaves bald
       * patches, and because the PRNG is seeded an unlucky field would be
       * *permanent* rather than occasional. A jittered grid guarantees even
       * coverage by construction while the jitter hides the lattice.
       */
      const aspect = env.w / Math.max(1, env.h);
      const cols = Math.max(1, Math.round(Math.sqrt(TARGET * aspect)));
      const rows = Math.max(1, Math.round(TARGET / cols));
      const cellW = env.w / cols;
      const cellH = env.h / rows;

      nodes = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          // ±40% of a cell: enough to break the grid, not enough to reopen gaps.
          const hx = (c + 0.5 + (rnd() - 0.5) * 0.8) * cellW;
          const hy = (r + 0.5 + (rnd() - 0.5) * 0.8) * cellH;
          // Start scattered; the draw loop eases them home.
          nodes.push({ x: rnd() * env.w, y: rnd() * env.h, hx, hy });
        }
      }
    },

    draw(ctx, env) {
      ctx.clearRect(0, 0, env.w, env.h);

      const ease = env.dt > 0 ? Math.min(1, env.dt * 2.4) : 1;

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        // Slow sinusoidal drift so the field breathes rather than freezing.
        const driftX = Math.sin(env.t * 0.3 + i) * 6;
        const driftY = Math.cos(env.t * 0.24 + i * 1.7) * 6;
        n.x += (n.hx + driftX - n.x) * ease;
        n.y += (n.hy + driftY - n.y) * ease;
      }

      // Edges first, so nodes sit on top of them.
      if (env.pointer.active) {
        const near: Node[] = [];
        for (const n of nodes) {
          if (near.length >= MAX_NEAR) break;
          if (Math.hypot(n.x - env.pointer.x, n.y - env.pointer.y) < RADIUS) near.push(n);
        }

        ctx.lineWidth = 1;
        // Only nodes already inside the radius are paired — never an all-pairs
        // loop over the full cloud.
        for (let i = 0; i < near.length; i++) {
          let drawn = 0;
          for (let j = i + 1; j < near.length && drawn < MAX_EDGES; j++) {
            const d = Math.hypot(near[i].x - near[j].x, near[i].y - near[j].y);
            if (d > RADIUS * 0.55) continue;
            ctx.globalAlpha = (1 - d / (RADIUS * 0.55)) * 0.5;
            ctx.strokeStyle = env.fg;
            ctx.beginPath();
            ctx.moveTo(near[i].x, near[i].y);
            ctx.lineTo(near[j].x, near[j].y);
            ctx.stroke();
            drawn++;
          }
        }
      }

      // Squares, not circles — the zero-radius rule holds inside canvases too.
      ctx.fillStyle = env.fg;
      for (const n of nodes) {
        const d = env.pointer.active
          ? Math.hypot(n.x - env.pointer.x, n.y - env.pointer.y)
          : Infinity;
        const near = d < RADIUS;
        // 0.7/2px, not 0.55/1.5 — at the smaller values the field read as dust
        // on an ink ground rather than as a structure.
        ctx.globalAlpha = near ? 1 : 0.7;
        const s = near ? 3 : 2;
        ctx.fillRect(n.x - s / 2, n.y - s / 2, s, s);
      }

      ctx.globalAlpha = 1;
    },
  };
}

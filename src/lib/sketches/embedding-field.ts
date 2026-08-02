import { makeRandom, type SketchEnv, type SketchInstance } from '../client/canvas';

/**
 * Multilingual RAG Platform — "Embedding Field".
 *
 * A point cloud that settles into semantic clusters, with nearest-neighbour
 * edges drawing only near the cursor: retrieval, made visible.
 *
 * Seeded, so the composition is identical on every reload. A different picture
 * each visit reads as noise rather than authorship.
 */
const COUNT = 180;
const CLUSTERS = 4;
const RADIUS = 150;
const MAX_EDGES = 6;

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
       * One centre per quadrant, jittered — not four purely random points.
       * Random placement left every cluster bunched in the left half of the
       * canvas with the right half empty: the seed is deterministic, so an
       * unlucky layout would have been permanent rather than occasional.
       */
      const centres = Array.from({ length: CLUSTERS }, (_, i) => {
        const gx = i % 2;
        const gy = Math.floor(i / 2);
        return {
          x: env.w * (0.28 + gx * 0.44 + (rnd() - 0.5) * 0.12),
          y: env.h * (0.28 + gy * 0.44 + (rnd() - 0.5) * 0.12),
        };
      });

      nodes = Array.from({ length: COUNT }, (_, i) => {
        const c = centres[i % CLUSTERS];
        // Gaussian-ish spread: two uniforms averaged, so clusters have soft
        // edges instead of hard discs.
        const sx = (rnd() + rnd() - 1) * env.w * 0.13;
        const sy = (rnd() + rnd() - 1) * env.h * 0.13;
        const hx = c.x + sx;
        const hy = c.y + sy;
        // Start scattered; the draw loop eases them home.
        return { x: rnd() * env.w, y: rnd() * env.h, hx, hy };
      });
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

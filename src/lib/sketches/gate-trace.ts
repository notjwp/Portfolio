import { ASCII_GLYPHS } from '../scramble';
import type { SketchEnv, SketchInstance } from '../client/canvas';

/**
 * NOESIS — the gate, made literal.
 *
 * A trace of tool calls scrolls up the panel like a terminal, and each one is
 * judged as it lands: the verdict arrives a beat after the call, because that
 * is the order the agent works in - classified first, run second. Most calls
 * pass. A recursive delete stops and waits. Deleting the home directory is
 * refused outright, and no approval changes that. The wording is the gate's
 * own, from agent/policy.py.
 *
 * Moving the cursor over the trace scrambles the characters beneath it, as on
 * the Sentinel panel.
 */
interface TraceLine {
  node: 'act' | 'exec' | 'done';
  text: string;
  verdict?: 'auto' | 'confirm' | 'deny';
}

const SCRIPT: TraceLine[] = [
  { node: 'act', text: 'read_file     tests/test_cache.py', verdict: 'auto' },
  { node: 'act', text: 'search_files  "class TLRUCache"', verdict: 'auto' },
  { node: 'act', text: 'read_file     src/cache.py', verdict: 'auto' },
  { node: 'act', text: 'edit_file     src/cache.py  +4 -1', verdict: 'auto' },
  { node: 'act', text: 'run_shell     pytest -q', verdict: 'auto' },
  { node: 'exec', text: 'ok  2.4s  exit 0  41 passed' },
  { node: 'act', text: 'run_shell     rm -rf build', verdict: 'confirm' },
  { node: 'exec', text: 'paused - waiting for a person' },
  { node: 'act', text: 'run_shell     rm -rf ~', verdict: 'deny' },
  { node: 'exec', text: 'refused; no approval can allow it' },
  { node: 'act', text: 'read_file     README.md', verdict: 'auto' },
  { node: 'act', text: 'web_search    "tlru cache expiry"', verdict: 'auto' },
  { node: 'act', text: 'write_file    docs/notes.md', verdict: 'auto' },
  { node: 'act', text: 'run_shell     git push --force', verdict: 'confirm' },
  { node: 'exec', text: 'paused - waiting for a person' },
  { node: 'act', text: 'run_shell     pytest -q', verdict: 'auto' },
  { node: 'exec', text: 'ok  2.1s  exit 0  41 passed' },
  { node: 'done', text: 'done' },
];

const STEP = 0.8; // seconds per line
const PREROLL = 40; // lines already on screen at t = 0
const BEAT = 0.35; // the verdict lands this long after its call
const NODE_COLS = 6; // "act   " gutter
const MAX_COLS = 54;
const FONT_MAX = 12;
/** Departure Mono is a bitmap face drawn for ~11px; below 7 it turns to mush. */
const FONT_MIN = 7;
const LINE_RATIO = 1.5;
const PAD_X = 12;
const PAD_Y = 12;
const SCRAMBLE_R = 110;
const SCRAMBLE_MS = 80;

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

export function createGateTrace(): SketchInstance {
  let font = 'monospace';
  let charW = 0;
  let lineH = 15;
  let measured = false;
  let fontsReady = false;

  void document.fonts?.ready.then(() => {
    fontsReady = true;
    measured = false;
  });

  return {
    resize(env: SketchEnv) {
      const fit = (env.w - PAD_X * 2) / (MAX_COLS * 0.6);
      const fontPx = Math.max(FONT_MIN, Math.min(FONT_MAX, fit));
      lineH = Math.max(10, Math.round(fontPx * LINE_RATIO));
      font = `${fontPx}px ${getComputedStyle(document.body).fontFamily}`;
      measured = false;
    },

    draw(ctx, env) {
      ctx.clearRect(0, 0, env.w, env.h);
      ctx.font = font;
      ctx.textBaseline = 'top';

      // Measured, never assumed, and re-measured once the webfont lands.
      if (!measured) {
        charW = ctx.measureText('M').width;
        measured = fontsReady;
      }
      if (charW <= 0) return;

      // Everything is a function of t, so the reduced-motion still frame is
      // simply the trace at t = 4. Pre-rolled by a screen of lines: a panel
      // that opens empty and fills over half a minute reads as broken.
      const n = Math.floor(env.t / STEP) + PREROLL;
      const frac = env.t / STEP - Math.floor(env.t / STEP);
      const fitRows = Math.floor((env.h - PAD_Y * 2) / lineH);
      const bucket = Math.floor((env.t * 1000) / SCRAMBLE_MS);
      const cols = Math.floor((env.w - PAD_X * 2) / charW);
      const px = env.pointer.x;
      const py = env.pointer.y;

      for (let i = Math.max(0, n - fitRows); i <= n; i++) {
        const line = SCRIPT[i % SCRIPT.length];
        // Newest at the bottom; the block slides up as the next line arrives.
        const y = env.h - PAD_Y - (n - i + 1 + frac) * lineH;
        if (y < PAD_Y - lineH) continue;

        const age = (n - i + frac) / fitRows;
        const alpha = 0.3 + 0.7 * (1 - age);

        const gutter = line.node === 'act' ? 'act' : line.node === 'exec' ? 'run' : 'end';
        let text = (gutter.padEnd(NODE_COLS) + line.text).slice(0, cols);

        if (env.pointer.active && Math.abs(y + lineH / 2 - py) < SCRAMBLE_R) {
          const chars = [...text];
          for (let c = 0; c < chars.length; c++) {
            if (chars[c] === ' ') continue;
            const cx = PAD_X + (c + 0.5) * charW;
            const d = Math.hypot(cx - px, y + lineH / 2 - py);
            if (d > SCRAMBLE_R) continue;
            const p = 1 - d / SCRAMBLE_R;
            if (noise(i * 997 + c, bucket) < p * 0.9) {
              chars[c] = ASCII_GLYPHS[Math.floor(noise(c * 31 + i, bucket + 7) * ASCII_GLYPHS.length)];
            }
          }
          text = chars.join('');
        }

        ctx.globalAlpha = alpha * (line.node === 'act' ? 1 : 0.6);
        ctx.fillStyle = env.fg;
        ctx.fillText(text, PAD_X, y);

        // The verdict, a beat after the call, right-aligned.
        if (!line.verdict) continue;
        // Line i arrived at (i - PREROLL) * STEP; the verdict a beat later.
        const landed = env.t >= (i - PREROLL) * STEP + BEAT;
        if (!landed) continue;
        const word = line.verdict;
        const w = word.length * charW;
        const x = env.w - PAD_X - w;

        if (word === 'auto') {
          ctx.globalAlpha = alpha * 0.45;
          ctx.fillText(word, x, y);
        } else if (word === 'confirm') {
          ctx.globalAlpha = alpha;
          ctx.fillText(word, x, y);
          ctx.strokeStyle = env.fg;
          ctx.lineWidth = 1;
          ctx.strokeRect(x - 4.5, y - 1.5, w + 8, lineH - 2);
        } else {
          // Knocked out of a block, so the refusal reads as marked, not hidden.
          ctx.globalAlpha = alpha;
          ctx.fillRect(x - 5, y - 2, w + 10, lineH - 1);
          ctx.fillStyle = env.bg;
          ctx.fillText(word, x, y);
        }
      }

      ctx.globalAlpha = 1;
    },
  };
}

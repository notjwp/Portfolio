// The ribbon he speaks and the scrolls in the library: where they run, where they stand, and the sheets they are made of.
import { BufferGeometry, InstancedBufferGeometry, InstancedBufferAttribute, BufferAttribute } from 'three';
import { clamp, mix, smooth } from '../lib/stage.js';
import { PATH, SAY } from './story.js';

const sheet = (g, cols, rows, put) => {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { pos.push(...put(i / cols, j / rows)); uv.push(i / cols, j / rows); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + cols + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); return g;
};
export const strip = (small) => sheet(new BufferGeometry(), small ? 220 : 340, 2, (u, v) => [u, 0.5 - v, 0]);
export const leaf = (small) => sheet(new BufferGeometry(), 1, small ? 150 : 240, () => [0, 0, 0]);

// the path as 512 evenly spaced points; returns how long it is and where the ribbon turns over
export function layPath(out) {
  const raw = [], step = 24, P = PATH;
  for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < step; j++) {
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], t = j / step;
    raw.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)));
  }
  raw.push(P.at(-1)); let l = 0; const len = raw.map((p, i) => (i ? (l += Math.hypot(...p.map((v, k) => v - raw[i - 1][k]))) : 0));
  for (let n = 0, i = 0; n < 512; n++) { const d = (n / 511) * l; while (i < len.length - 2 && len[i + 1] < d) i++; const t = clamp((d - len[i]) / (len[i + 1] - len[i] || 1)); for (let k = 0; k < 3; k++) out[n * 4 + k] = mix(raw[i][k], raw[i + 1][k], t); }
  return { total: l, gate: len[Math.round(SAY.gate * step)] };
}

// the wall: 25 by 11, one page of the middle missing (that is the one that is found), four more that come close
const COLS = 25, ROWS = 11, BEST = { '-7,2': 0, '5,3': 1, '-4,-3': 3, '8,-2': 4 };
export function pages(small) {
  const g = sheet(new InstancedBufferGeometry(), 1, small ? 26 : 40, () => [0, 0, 0]), shelf = [], slot = []; let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), order = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const x = c - 12, y = r - 5; if (x || y) order.push([x, y, rnd()]); }
  order.sort((a, b) => a[2] - b[2]); const n = order.length;
  order.forEach(([x, y], i) => {
    let u, v; do { u = (rnd() - 0.5) * 420; v = (rnd() - 0.5) * 330; } while (Math.hypot(u, v) < 46);   // nothing flies straight at the camera
    const best = BEST[`${x},${y}`] ?? -1; shelf.push(u, v, i / n, rnd()); slot.push(x * 84, y * 104, best >= 0 ? [2, 5, 0, 4, 1][best] : Math.floor(rnd() * 7), best);
  });
  g.setAttribute('aShelf', new InstancedBufferAttribute(new Float32Array(shelf), 4)); g.setAttribute('aSlot', new InstancedBufferAttribute(new Float32Array(slot), 4)); g.instanceCount = n; return g;
}
// between two stops of the found page
export function between(stops, p, out) {
  let i = 0; while (i < stops.length - 2 && p > stops[i + 1][0]) i++; const a = stops[i], b = stops[i + 1], t = smooth((p - a[0]) / (b[0] - a[0]));
  for (let k = 1; k < a.length; k++) out[k] = mix(a[k], b[k], t); return out;
}

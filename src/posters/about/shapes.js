// Everything on the page that has a body, and everything in the sky.
import { BufferGeometry, BufferAttribute, InstancedBufferGeometry, InstancedBufferAttribute } from 'three';
import figs from './figs.json';
class Pile {
  constructor() { this.p = []; this.n = []; this.h = []; this.k = []; this.m = []; this.i = []; }
  get count() { return this.p.length / 3; }
  add(p, n, h, kind, shade = 1, move = [0, 0, 0, -1]) { this.p.push(...p); this.n.push(...n); this.h.push(...h); this.k.push(kind, shade); this.m.push(...move); return this.count - 1; }
  // four corners in order around the face; hatch at each corner
  face(c, n, h, kind, shade, move) { const a = c.map((v, j) => this.add(v, n, h[j], kind, shade, move)); this.i.push(a[0], a[1], a[2], a[0], a[2], a[3]); }
  // the lines run along the longest side, like the grain of a plank
  box(x, y, z, w, h, d, { kind = 0, shade = 1, move } = {}) {
    const s = [w, h, d], c = [x, y, z];
    for (let a = 0; a < 3; a++) for (const e of [-1, 1]) {
      const u = (a + 1) % 3, v = (a + 2) % 3, n = [0, 0, 0]; n[a] = e; const across = s[u] < s[v] ? u : v, along = across === u ? v : u;
      const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const q = [...c]; q[a] += (e * s[a]) / 2; q[u] += (i * s[u]) / 2; q[v] += (j * s[v]) / 2; return q; }); if (e < 0) pts.reverse();
      this.face(pts, n, pts.map((q) => [q[across], q[along]]), kind, shade, move);
    }
    return this;
  }
  // something turned on a lathe: [radius, height] from the bottom up
  turned(x, y, z, profile, seg, { kind = 0, shade = 1, move, axis = 'y' } = {}) {
    const put = (a, b, c) => (axis === 'y' ? [a, b, c] : axis === 'x' ? [b, a, c] : [a, c, b]); let len = 0;
    for (let j = 0; j < profile.length - 1; j++) {
      const [r0, y0] = profile[j], [r1, y1] = profile[j + 1], l = Math.hypot(r1 - r0, y1 - y0); if (l < 1e-6) continue; const nr = (y1 - y0) / l, ny = (r0 - r1) / l, base = this.count;
      for (let s = 0; s <= seg; s++) { const a = (s / seg) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); for (const [r, yy, e] of [[r0, y0, 0], [r1, y1, l]]) { const v = put(c * r, yy, q * r); this.add([x + v[0], y + v[1], z + v[2]], put(c * nr, ny, q * nr), [len + e, a * 40], kind, shade, move); } }
      for (let s = 0; s < seg; s++) { const a = base + s * 2; this.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } len += l;
    }
    return this;
  }
  build() { const g = new BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new BufferAttribute(new Float32Array(a), s)); f('position', this.p, 3); f('normal', this.n, 3); f('hatch', this.h, 2); f('kind', this.k, 2); f('move', this.m, 4); g.setIndex(this.i); return g; }
}

export const SPOT = [960, 570], RING = 285, COIN = 40, REST = [984, 565];
export const COINS = [-133, -107, -73, -47].map((a) => [SPOT[0] + Math.cos((a * Math.PI) / 180) * RING, SPOT[1] + 2 + Math.sin((a * Math.PI) / 180) * RING]);
export function coins(small) {
  const o = new Pile(), r = COIN, h = 5; for (let i = 0; i < 4; i++) { o.turned(0, 0, 0, [[r - 0.6, -h], [r - 0.6, h]], small ? 40 : 64, { axis: 'z', kind: i }); const a = r + 2; for (const e of [-1, 1]) o.face([[-a, -a], [a, -a], [a, a], [-a, a]].map(([x, y]) => [x, y, e * (h + 0.6)]), [0, 0, e], [[0, 0], [1, 0], [1, 1], [0, 1]], i, 1); }
  return o.build();
}
// ---- the two arms: two sheets with room to bend, in the measure of the drawings (1536 x 624 each). z says which arm
export function arms(small) {
  const p = [], ix = [], n = small ? 64 : 110, m = small ? 26 : 44; for (const side of [0, 1]) { const b = p.length / 3; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) p.push((1536 * i) / n, (624 * j) / m, side); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = b + j * (n + 1) + i, c = a + n + 1; ix.push(a, c, a + 1, c, c + 1, a + 1); } }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); return g;
}
// ---- the lettering, in pieces. On a phone only the middle of the page fits, so there the name and the first line stand in the middle at first and move to their places as you scroll
// a piece: left, top, right, bottom, half of the page (0 left, 1 right), and where it goes on a phone: middle x, y of the baseline, size. Without that it is not there yet
export function lettering({ cut, open, halves, role }) {
  // on the page the W stands alone in the middle, on a phone it goes back next to the first name
  const [first, w, last] = halves, k = 0.585, size = (h) => (h[1] - h[0]) * k, gap = 15 * k, x0 = 960 - (size(first) + gap + size(w)) / 2, name = (h, side, x, y) => [h[0] - 10, 20, h[1] + 10, 244, side, 205, x, y, k];
  const list = [name(first, 0, x0 + size(first) / 2, 138), name(w, 0, x0 + size(first) + gap + size(w) / 2, 138), name(last, 1, 960, 240), [0, 20, 56, 1180, 0], [role[0] - 8, 246, role[1] + 8, 284, 0, 270, 960, 1092, 1.06], [role[1] + 10, 246, 972, 284, 0], [56, 284, 972, 1180, 0], [972, 246, 1920, 888, 1],
    [1044, 888, 1160, 1018, 1, 968, 748, 992, 0.96], [1160, 888, cut + 4, 950, 1, 928, 1000, 950, 0.98], [cut + 4, 888, open + 12, 950, 1, 928, 962, 996, 0.98], [1044, 1018, 1160, 1180, 1], [1160, 950, 1900, 1180, 1]];
  const p = [], to = [], kind = [], ix = []; for (const [x0, y0, x1, y1, side, base, mx, my, k] of list) { const b = p.length / 3, there = mx !== undefined; for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) { p.push(x, y, 0); to.push(there ? mx + (x - (x0 + x1) / 2) * k : x, there ? my + (y - base) * k : y); kind.push(side, there ? 0 : 1); } ix.push(b, b + 2, b + 1, b + 2, b + 3, b + 1); }
  const g = new BufferGeometry(); for (const [n, a, s] of [['position', p, 3], ['to', to, 2], ['kind', kind, 2]]) g.setAttribute(n, new BufferAttribute(new Float32Array(a), s)); g.setIndex(ix); return g;
}


const plain = (sets, index) => { const g = new BufferGeometry(); for (const [n, a, s] of sets) g.setAttribute(n, new BufferAttribute(new Float32Array(a), s)); g.setIndex(index); return g; };

// ---- the lines the drawing starts from: through the gap between the two fingers, and two circles that touch each other there, one for each arm
// a line: how far along it, how long after the start it begins, how long it takes, how strong it is
export function pen() {
  const p = [], side = [], info = [], ix = [], [sx, sy] = SPOT, L = 52, R = 1898, T = 22, B = 1178;
  const line = (pts, at, took, strong) => { const n = pts.length, base = p.length / 3; let len = [0]; for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); pts.forEach(([x, y], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d; for (const e of [-1, 1]) { p.push(x, y, 0); side.push(nx * e, ny * e, e); info.push(len[i], len[n - 1], at, took, strong); } }); for (let i = 0; i < n - 1; i++) { const a = base + i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } };
  const arc = (x, y, r, a, b, n = 96) => Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * Math.PI) / 180; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; });
  line([[sx, T], [sx, B]], 0, 0.9, 1); line([[L, sy], [R, sy]], 0.1, 1, 1);
  for (const [x, y] of [[L, T], [R, B], [R, T], [L, B]]) line([[x, y], [sx, sy]], 0.25 + (x > sx ? 0.12 : 0), 1, 0.8);
  line(arc(L, sy, sx - L, -60, 60), 0.35, 1.1, 1); line(arc(R, sy, R - sx, 240, 120), 0.45, 1.1, 1); line(arc(sx, sy, 546, -90, 270, 160), 0.5, 1.3, 0.8);
  for (const x of [L + (R - L) * 0.382, L + (R - L) * 0.618]) line(x < sx ? [[x, B], [x, T]] : [[x, T], [x, B]], 0.55, 0.9, 0.7); for (const y of [T + (B - T) * 0.382, T + (B - T) * 0.618]) line(y < sy ? [[R, y], [L, y]] : [[L, y], [R, y]], 0.7, 1, 0.55);
  return plain([['position', p, 3], ['side', side, 3], ['info', info.flatMap((v, i) => (i % 5 === 4 ? [] : [v])), 4], ['strong', info.filter((_, i) => i % 5 === 4), 1]], ix);
}

// ---- the stars that are always there: far from the middle, where on their circle, size, chance. Each is a short bow, so it can draw a line while the sky turns
export function stars(small) {
  const n = small ? 1200 : 2900, seg = small ? 6 : 8, g = new InstancedBufferGeometry(), c = [], ix = [], a = new Float32Array(n * 4); for (let i = 0; i <= seg; i++) c.push(i / seg, -1, 0, i / seg, 1, 0); for (let i = 0; i < seg; i++) { const b = i * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < n; i++) a.set([60 + 2300 * Math.sqrt(rnd()), rnd() * Math.PI * 2, 0.62 + 2.1 * rnd() ** 7, rnd()], i * 4);
  g.setAttribute('position', new BufferAttribute(new Float32Array(c), 3)); g.setAttribute('star', new InstancedBufferAttribute(a, 4)); g.setIndex(ix); g.instanceCount = n; return g;
}
// ---- the ink of the two arms, dot by dot, with the place of each in the three pictures and on the poster that follows
export function dust(bytes, land, small) {
  const all = new Uint16Array(bytes), n = small ? 21000 : all.length / 10, g = new InstancedBufferGeometry(), raw = (k, size) => { const a = new Uint16Array(n * size); for (let i = 0; i < n; i++) for (let j = 0; j < size; j++) a[i * size + j] = all[i * 10 + k + j]; return new InstancedBufferAttribute(a, size, true); };
  g.setAttribute('position', new BufferAttribute(new Float32Array([0, -1, 0, 0, 1, 0, 1, -1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.setAttribute('home', raw(0, 4)); g.setAttribute('more', raw(4, 4)); g.setAttribute('chance', raw(8, 2)); g.setAttribute('land', new InstancedBufferAttribute(new Uint16Array(land, 0, n * 2), 2, true)); g.instanceCount = n; return g;
}

// ---- the three pictures. Their own measure: the middle is 0, the sheet is 1 high and 1.5 wide
export const PLACE = figs;
export function figures() { const p = [], ix = [], n = 24, m = 16; for (let k = 0; k < 3; k++) { const b = p.length / 3; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) p.push(1.5 * (i / n - 0.5), j / m - 0.5, k); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = b + j * (n + 1) + i, c = a + n + 1; ix.push(a, c, a + 1, c, c + 1, a + 1); } } return plain([['position', p, 3]], ix); }
const at = (w, h) => ([x, y]) => [(x - 0.5) * w, (y - 0.5) * h];
// their stars, and which of them a line joins
export const NODES = [
  [[0.5, 0.118], [0.5, 0.239], [0.2, 0.255], [0.8, 0.255], [0.216, 0.303], [0.785, 0.303], [0.05, 0.718], [0.378, 0.718], [0.622, 0.718], [0.948, 0.718], [0.216, 0.812], [0.785, 0.812]].map(at(1, 1)),
  [[0.029, 0.709], [0.242, 0.588], [0.507, 0.43], [0.833, 0.258], [0.975, 0.173]].map(at(1.5, 0.8433)),
  [[0.148, 0.348], [0.084, 0.483], [0.181, 0.63], [0.29, 0.745], [0.517, 0.762], [0.79, 0.742], [0.884, 0.663], [0.957, 0.67], [0.519, 0.113], [0.352, 0.198], [0.71, 0.243], [0.7, 0.6], [0.372, 0.589], [0.517, 0.641], [0.888, 0.548]].map(at(1.5, 1)),
];
const JOIN = [[[0, 1], [1, 2], [1, 3], [2, 4], [3, 5], [4, 6], [4, 7], [5, 8], [5, 9], [6, 10], [7, 10], [8, 11], [9, 11]], [[0, 1], [1, 2], [2, 3], [3, 4]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [6, 14], [13, 8], [8, 9], [8, 10], [9, 12], [10, 11], [12, 11]]];
const BIG = [[1, 6, 9, 10, 11], [0, 3, 4], [1, 7, 8, 4]];
// what is measured on them. In the measure of the page: the bar the arrow has to clear, and the ship from one end to the other
export const RULE = { wide: [[1, 640, 690, 1500, 690, 1], [2, 210, 918, 1448, 918, 0]], tall: [[1, 905, 545, 1205, 545, 1], [2, 708, 628, 1210, 628, 0]] };
// info: which picture, its turn (0..1), what it is (0 a line, 1 a star, 2 a line on the page), size
export function lines(tall) {
  const p = [], a = [], b = [], info = [], ix = [], put = (A, B, i) => { const o = p.length / 3; for (const [x, y] of [[0, -1], [0, 1], [1, -1], [1, 1]]) { p.push(x, y, 0); a.push(...A); b.push(...B); info.push(...i); } ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); };
  JOIN.forEach((list, k) => list.forEach(([i, j], n) => put(NODES[k][i], NODES[k][j], [k, n / list.length, 0, 1 / list.length])));
  for (const [k, x0, y0, x1, y1, bar] of RULE[tall ? 'tall' : 'wide']) { put([x0, y0], [x1, y1], [k, 0.1, 2, 0.5]); const n = bar ? 24 : 1; for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, h = bar ? (i % 6 ? 7 : 14) : 13; put([x, y0 + (bar ? 0 : -h)], [x, y0 + h], [k, 0.1 + (0.5 * i) / n, 2, 0.1]); } }
  NODES.forEach((list, k) => list.forEach((c, i) => put(c, c, [k, i / list.length, 1, BIG[k].includes(i) ? 1.5 : 0.85])));
  return plain([['position', p, 3], ['from', a, 2], ['to', b, 2], ['info', info, 4]], ix);
}
// ---- the words: [which picture they belong to (0 the first words), turn, text, x, baseline, where that x is in the line (0 left, .5 middle, 1 right), size]
const SAY = {
  wide: [[0, 0, 'I build AI', 960, 446, 0.5, 1], [0, 1, 'that holds up', 960, 556, 0.5, 1], [0, 2, 'under real input', 960, 666, 0.5, 1], [0, 3, 'for real people.', 960, 776, 0.5, 1],
    [1, 0, 'STEP 1', 125, 446, 0, 1.4], [1, 1, 'Decide', 118, 620, 0, 1], [1, 2, 'First, decide what a', 124, 712, 0, 1], [1, 3, 'good answer looks like', 124, 764, 0, 1], [1, 4, 'A GOOD ANSWER', 1034, 958, 0.5, 1.45], [1, 5, 'LIBRA', 1290, 958, 0.5, 1.3],
    [2, 0, 'STEP 2', 1171, 784, 0, 1.4], [2, 1, 'Clear', 1164, 952, 0, 1], [2, 2, 'Then the cheapest thing', 1170, 1042, 0, 1], [2, 3, 'that clears the bar', 1170, 1094, 0, 1], [2, 4, 'THE CHEAPEST THING', 690, 404, 0.5, 1.45], [2, 5, 'THE BAR', 1500, 668, 1, 1.45], [2, 6, 'SAGITTA', 690, 432, 0.5, 1.3],
    [3, 0, 'STEP 3', 1441, 324, 0, 1.4], [3, 1, 'Build', 1434, 494, 0, 1], [3, 2, 'Build it end to end from', 1440, 582, 0, 0.94], [3, 3, 'ingestion to interface', 1440, 632, 0, 0.94], [3, 4, 'INGESTION', 210, 968, 0, 1.45], [3, 5, 'END TO END', 829, 968, 0.5, 1.45], [3, 6, 'INTERFACE', 1448, 968, 1, 1.45], [3, 7, 'ARGO NAVIS', 829, 1000, 0.5, 1.3]],
  tall: [[0, 0, 'I build AI', 960, 470, 0.5, 0.7], [0, 1, 'that holds up', 960, 550, 0.5, 0.7], [0, 2, 'under real input', 960, 630, 0.5, 0.7], [0, 3, 'for real people.', 960, 710, 0.5, 0.7],
    [1, 0, 'STEP 1', 960, 790, 0.5, 1.1], [1, 1, 'Decide', 960, 918, 0.5, 0.76], [1, 2, 'First, decide what a', 960, 990, 0.5, 0.92], [1, 3, 'good answer looks like', 960, 1038, 0.5, 0.92], [1, 4, 'A GOOD ANSWER', 812, 646, 0.5, 1],
    [2, 0, 'STEP 2', 960, 790, 0.5, 1.1], [2, 1, 'Clear', 960, 918, 0.5, 0.76], [2, 2, 'Then the cheapest thing', 960, 990, 0.5, 0.92], [2, 3, 'that clears the bar', 960, 1038, 0.5, 0.92], [2, 5, 'THE BAR', 1205, 586, 1, 1],
    [3, 0, 'STEP 3', 960, 790, 0.5, 1.1], [3, 1, 'Build', 960, 918, 0.5, 0.76], [3, 2, 'Build it end to end from', 960, 990, 0.5, 0.92], [3, 3, 'ingestion to interface', 960, 1038, 0.5, 0.92], [3, 4, 'INGESTION', 708, 666, 0, 1], [3, 6, 'INTERFACE', 1210, 666, 1, 1]],
};
export function sayings(sky, tall) {
  const p = [], uv = [], info = [], ix = []; for (const [k, turn, text, x, y, mid, size] of SAY[tall ? 'tall' : 'wide']) {
    const [x0, x1, base, s] = sky[text], free = s < 60 ? 9 : 0, pad = 6 + free, up = s * 0.98 + free, low = s * 0.32 + free, left = x - (x1 - x0) * size * mid, o = p.length / 3;
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { p.push(left + (i ? (x1 - x0 + pad) : -pad) * size, y + (j ? low : -up) * size, 0); uv.push((i ? x1 + pad : x0 - pad) / 1920, (base + (j ? low : -up)) / 1200); info.push(k, turn, j, (up + low) * size); } ix.push(o, o + 2, o + 1, o + 2, o + 3, o + 1);
  }
  return plain([['position', p, 3], ['uv', uv, 2], ['info', info, 4]], ix);
}
// ---- the tail of the gold star
export const TAIL = 40;
export function tail() { const p = [], ix = []; for (let i = 0; i < TAIL; i++) p.push(i / (TAIL - 1), -1, 0, i / (TAIL - 1), 1, 0); for (let i = 0; i < TAIL - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const g = plain([['position', p, 3]], ix); g.setAttribute('at', new BufferAttribute(new Float32Array(TAIL * 6), 3)); g.setAttribute('way', new BufferAttribute(new Float32Array(TAIL * 4), 2)); return g; }

// The stones of the temple, measured on the drawing (1536 x 864). Each is a flat shape and how far it stands out of the page.
import { BufferGeometry, BufferAttribute } from 'three';
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], list = [], add = (row, out, ...shapes) => { for (const s of shapes) list.push({ row, out, s }); };
const course = (row, out, xs, y0, y1) => add(row, out, ...xs.slice(1).map((x, i) => box(xs[i], y0, x, y1)));
course(0, 150, [217, 379, 536, 729.5, 1031.5, 1156, 1320], 786, 825); course(1, 118, [254, 397, 592.5, 766.5, 935.5, 1137.5, 1282], 751, 786); course(2, 88, [286, 437, 601.5, 766.5, 931.5, 1094, 1250], 717, 751);
for (const c of [354, 518, 683.8, 849.8, 1015.3, 1180.6]) {
  const w = (y) => 31.4 + (y - 345) * 0.0322, drum = (a, b) => [[c - w(a), a], [c + w(a), a], [c + w(b), b], [c - w(b), b]];
  [[638, 717], [546, 638], [450, 546], [338, 450]].forEach(([a, b], i) => add(3 + i, 62, drum(a, b))); add(7, 70, [[c - 46, 297], [c + 46, 297], [c + 46, 313], [c + 34, 338], [c - 34, 338], [c - 46, 313]]);
}
course(8, 66, [318, 405.5, 516, 682, 1080, 1218], 255, 297); course(9, 60, [318, 368, 449, 496, 576, 622.5, 701, 748, 822, 868.5, 940, 987, 1056, 1103, 1170, 1220], 187, 255); course(10, 84, [290, 937, 1248], 168, 187);
add(11, 54, [[365, 168], [677, 99.5], [677, 168]], [[677, 99.5], [768, 80], [935, 116], [935, 168], [677, 168]], [[935, 116], [1172, 168], [935, 168]]);
add(12, 88, [[284, 157], [676, 72.8], [676, 99.7], [365, 168], [284, 168]], [[676, 72.8], [768, 53], [768, 80], [676, 99.7]], [[768, 53], [935, 89], [935, 116], [768, 80]], [[935, 89], [1252, 157], [1252, 168], [1172, 168], [935, 116]]);
add(13, 50, [[285, 108], [327, 108], [327, 147.5], [285, 156.5]], [[742, 12], [794, 12], [794, 58], [768, 52.8], [742, 58]].filter((_, i) => i !== 3), [[1211, 108], [1252, 108], [1252, 157], [1211, 148]]);

export const STONES = list.map(({ row, out, s }) => { const xs = s.map((p) => p[0]), ys = s.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); return { row, out, s, x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: (x1 - x0) / 2, h: (y1 - y0) / 2 }; });

// every face is cut into a fan round its middle, and each corner knows how far it is from the edge: that is how the empty sides are drawn as nothing but lines
export function stones() {
  const pos = [], info = [], nor = [];
  STONES.forEach(({ s, x, y, out }, id) => {
    const d = out / 2, n = s.length, face = (pts, normal, kind) => {
      const m = pts.reduce((a, p) => a.map((v, i) => v + p[i] / pts.length), [0, 0, 0]);
      pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], e = b.map((v, j) => v - a[j]), len = Math.hypot(...e), r = m.map((v, j) => v - a[j]), k = (r[0] * e[0] + r[1] * e[1] + r[2] * e[2]) / len / len, far = Math.hypot(...r.map((v, j) => v - e[j] * k)); for (const [p, v] of [[a, 0], [b, 0], [m, far]]) { pos.push(...p); info.push(id, kind, v); nor.push(...normal); } });
    };
    const at = (p, z) => [p[0] - x, p[1] - y, z];
    face(s.map((p) => at(p, d)), [0, 0, 1], 0); face([...s].reverse().map((p) => at(p, -d)), [0, 0, -1], 2);
    s.forEach((a, i) => { const b = s[(i + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey); face([at(a, d), at(a, -d), at(b, -d), at(b, d)], [ey / l, -ex / l, 0], 1); });
  });
  const g = new BufferGeometry(); for (const [k, a] of [['position', pos], ['info', info], ['side', nor]]) g.setAttribute(k, new BufferAttribute(new Float32Array(a), 3)); return g;
}
// one soft shadow for each stone, and the dotted outline of where each one is supposed to be
export function shadows() { const n = STONES.length, pos = [], idx = []; for (let i = 0; i < n; i++) { for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pos.push(x, y, i); idx.push(...[0, 2, 1, 1, 2, 3].map((v) => v + i * 4)); } const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); return g; }
export function plan() {
  const pos = [], info = [], idx = []; for (const { s } of STONES) s.forEach((a, i) => { const b = s[(i + 1) % s.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, o = pos.length / 3; for (const [p, t] of [[a, 0], [b, l]]) for (const k of [-1, 1]) { pos.push(p[0], p[1], k); info.push(nx, ny, t); } idx.push(...[0, 1, 2, 2, 1, 3].map((v) => v + o)); });
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('info', new BufferAttribute(new Float32Array(info), 3)); g.setIndex(idx); return g;
}

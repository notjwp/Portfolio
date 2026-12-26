// The five snakes that crawl out of the picture. Each follows a fixed path, the way real ones do: the body goes where the head went.
// Points: x, y on the poster, then height: a (grows with the lifted layers) + b (does not).  `here` marks where the head waits for the gaze.
import { BufferGeometry, BufferAttribute } from 'three';
import { clamp, mix, smooth } from '../lib/stage.js';

const LINE = Array.from({ length: 9 }, (_, i) => [858 - i * 100, 1059, 108, 1]);
export const SNAKES = [
  { r: 23, l: 800, from: 0, wave: [20, 210], here: 15, points: [
    [630, 400, 95, -4], [616, 440, 95, 62], [600, 505, 95, 56], [556, 585, 40, 24], [430, 640, 30, 20], [330, 745, 30, 20], [440, 865, 30, 20], [640, 850, 30, 20], [790, 735, 30, 20], [930, 720, 30, 20],
    [1060, 820, 60, 26], [1150, 950, 200, 40], [1230, 975, 345, 50], [1290, 905, 385, 62], [1312, 830, 392, 70], [1318, 745, 392, 72],
    [1250, 680, 390, 72], [1160, 760, 330, 60], [1125, 930, 210, 34], [1060, 1040, 130, 22], [950, 1066, 108, 10], ...LINE] },
  { r: 15, l: 520, from: 0.12, wave: [17, 170], here: 12, points: [
    [560, 262, 95, -4], [530, 262, 95, 44], [462, 280, 95, 38], [380, 330, 30, 14], [290, 430, 30, 14], [250, 560, 30, 14], [380, 660, 30, 14], [600, 640, 30, 14], [800, 560, 30, 14], [905, 530, 130, 24], [975, 470, 300, 46], [1050, 415, 350, 62], [1140, 385, 352, 64]] },
  { r: 14, l: 460, from: 0.26, wave: [16, 160], here: 9, points: [
    [742, 338, 95, -4], [776, 344, 95, 42], [856, 372, 95, 36], [950, 450, 30, 14], [960, 590, 30, 14], [940, 720, 30, 16], [965, 800, 130, 24], [1020, 740, 290, 46], [1040, 650, 335, 60], [1075, 560, 338, 62]] },
  { r: 17, l: 640, from: 0.06, wave: [18, 190], here: 13, points: [
    [706, 440, 95, -4], [716, 470, 95, 46], [730, 536, 95, 40], [770, 650, 30, 15], [880, 800, 30, 15], [960, 970, 30, 15], [1120, 1100, 40, 16], [1340, 1140, 50, 18], [1580, 1110, 60, 20], [1730, 960, 100, 26], [1745, 740, 170, 34], [1690, 590, 300, 50], [1625, 490, 350, 64], [1545, 415, 352, 66]] },
  { r: 14, l: 470, from: 0.2, wave: [15, 160], here: 10, points: [
    [566, 372, 95, -4], [546, 400, 95, 38], [512, 480, 95, 34], [520, 590, 30, 12], [680, 700, 30, 12], [860, 860, 30, 12], [1010, 1010, 40, 14], [1200, 1070, 200, 24], [1390, 1040, 330, 40], [1475, 940, 385, 62], [1470, 800, 388, 64]] },
];

const N = 1024, SEP = 0.6;
// each path as N evenly spaced points; `out` is the table the shader reads
export function layPaths(out) {
  return SNAKES.map((s, row) => {
    const P = s.points, raw = [], step = 24; let mark = 0;
    for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < step; j++) {
      const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], t = j / step;
      if (i === s.here && !j) mark = raw.length;
      raw.push([0, 1, 2, 3].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)));
    }
    raw.push([...P.at(-1)]); if (s.here >= P.length - 1) mark = raw.length - 1;
    const run = (list) => { let l = 0; return list.map((p, i) => (i ? (l += Math.hypot(p[0] - list[i - 1][0], p[1] - list[i - 1][1], (p[2] - list[i - 1][2]) * SEP + p[3] - list[i - 1][3])) : 0)); };
    // winding from side to side, except where it leaves the picture, rears up, or lies down on line 43
    const at = run(raw), stop = at[mark], [amp, wave] = s.wave;
    const wound = raw.map((p, i) => {
      const q = raw[Math.max(0, i - 1)], r = raw[Math.min(raw.length - 1, i + 1)], tx = r[0] - q[0], ty = r[1] - q[1], l = Math.hypot(tx, ty) || 1, k = amp * smooth((at[i] - 110) / 160) * smooth((stop - 60 - at[i]) / 240) * Math.sin((at[i] / wave) * Math.PI * 2);
      return [p[0] - (ty / l) * k, p[1] + (tx / l) * k, p[2], p[3]];
    });
    const len = run(wound), total = len.at(-1);
    for (let n = 0, i = 0; n < N; n++) { const d = (n / (N - 1)) * total; while (i < len.length - 2 && len[i + 1] < d) i++; const t = clamp((d - len[i]) / (len[i + 1] - len[i] || 1)); for (let k = 0; k < 4; k++) out[(row * N + n) * 4 + k] = mix(wound[i][k], wound[i + 1][k], t); }
    const point = (d, o) => { const f = clamp(d / total) * (N - 1), i = Math.min(N - 2, f | 0), t = f - i, b = (row * N + i) * 4; for (let k = 0; k < 4; k++) o[k] = mix(out[b + k], out[b + 4 + k], t); return o; };
    return { ...s, total, stop: len[mark], point };
  });
}
export const PATH = [N, SNAKES.length];

// bit: how far down the body, angle around it, which snake, what it is (0 body, 1 tongue)
export function skin(small, shadow) {
  const bits = [], idx = [], strip = (rows, cols, snake, kind, angle) => {
    const base = bits.length / 4;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) bits.push(j / rows, angle(i / cols), snake, kind);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = base + j * (cols + 1) + i, b = a + cols + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  };
  SNAKES.forEach((s, n) => {
    const rows = Math.round((n ? 100 : 170) * (small ? 0.7 : 1));
    if (shadow) strip(rows, 2, n, 0, (u) => u * 2 - 1);
    else { strip(rows, small ? 12 : 18, n, 0, (u) => (u * 2 - 1) * Math.PI); strip(6, 2, n, 1, (u) => u * 2 - 1); }
  });
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(bits.length / 4 * 3), 3)); g.setAttribute('bit', new BufferAttribute(new Float32Array(bits), 4)); g.setIndex(idx); return g;
}

// NOESIS: the head breaks open along its own cracks, and the scroll pulls the thought out as a thread.
import { BufferGeometry, BufferAttribute, InterleavedBuffer, InterleavedBufferAttribute, Vector2, Vector3, Vector4, Quaternion, DoubleSide } from 'three';
import { clamp, mix, smooth, ramp, rand } from '../lib/stage.js';
import * as glsl from './shaders.js';
import { WIDE, TALL, PHONE, NEXT } from './story.js';
import { DESK } from '../lib/leaf.js';

const HOME = new Vector3(), HEART = [600, 352, 78];   // the middle of the hollow head

function build(ctx) {
  const { U, T, raw, sheet, layer, table, mouse, hit } = ctx;
  // ---- the marble pieces
  const info = new Uint32Array(raw.shards, 0, 4), [verts, count, K, VOID] = info;
  const centres = new Float32Array(raw.shards, 16, K * 3), at = 16 + K * 12;
  const stone = new BufferGeometry(), packed16 = new InterleavedBuffer(new Int16Array(raw.shards, at, verts * 6), 6), packed8 = new InterleavedBuffer(new Int8Array(raw.shards, at, verts * 12), 12);
  // positions are stored as sixteenths of a poster unit
  const xyz = new Float32Array(verts * 3); for (let i = 0; i < verts; i++) for (let j = 0; j < 3; j++) xyz[i * 3 + j] = packed16.array[i * 6 + j] / 16;
  stone.setAttribute('position', new BufferAttribute(xyz, 3)); stone.setAttribute('piece', new InterleavedBufferAttribute(packed16, 1, 3));
  stone.setAttribute('facing', new InterleavedBufferAttribute(packed8, 3, 8, true)); stone.setAttribute('kind', new InterleavedBufferAttribute(packed8, 1, 11));
  stone.setIndex(new BufferAttribute(new Uint32Array(raw.shards.slice(at + verts * 12, at + verts * 12 + count * 4)), 1));
  const move = table(K, 3), turn = new Quaternion(), push = new Quaternion();
  const pieces = Array.from({ length: K }, (_, i) => {
    const [x, y, z] = centres.subarray(i * 3, i * 3 + 3); move.data.set([x, y, z, 0], (K * 2 + i) * 4); move.data[(K + i) * 4 + 3] = 1;
    const dx = x - HEART[0], dy = y - HEART[1], d = Math.hypot(dx, dy) || 1, loose = i >= 40 && i !== VOID;
    const reach = loose ? 130 : 42 + 148 * Math.exp(-Math.max(0, d - 90) / 230), wait = loose ? 0 : clamp((d - 60) / 900, 0, 0.55);
    return { i, x, y, z, loose, wait, dir: [dx / d, -dy / d, 0.18 + 0.5 * Math.exp(-d / 150)], reach: i === VOID ? 0 : reach * rand(0.8, 1.2), axis: new Vector3(rand(-1, 1), rand(-1, 1), rand(-0.4, 0.4)).normalize(), spin: i === VOID ? 0 : rand(0.35, 0.95) * (loose ? 2 : 1), beat: rand(0, 6.28), p: [0, 0, 0], v: [0, 0, 0], r: [0, 0], w: [0, 0] };
  });

  // ---- where the thread goes: out of the head, round the loop, past the three Fates
  const line = [], node = [], knots = [];
  const to = (x, y, z) => line.push([x, y, z]);
  const bez = (a, b, c, d, z0, z1, n = 24) => { for (let i = line.length ? 1 : 0; i <= n; i++) { const t = i / n, s = 1 - t; to(s * s * s * a[0] + 3 * s * s * t * b[0] + 3 * s * t * t * c[0] + t * t * t * d[0], s * s * s * a[1] + 3 * s * s * t * b[1] + 3 * s * t * t * c[1] + t * t * t * d[1], mix(z0, z1, t)); } };
  bez([600, 352], [612, 318], [630, 262], [650, 245], 90, 150); knots.push(line.length - 1);
  bez([650, 245], [664, 232], [648, 212], [658, 198], 150, 130); bez([658, 198], [664, 190], [661, 183], [661.58, 174.92], 130, 64); knots.push(line.length - 1);
  bez([661.58, 174.92], [714.6, 192.15], [760.81, 225.72], [793.58, 270.82], 64, 64, 40); knots.push(line.length - 1);
  bez([793.58, 270.82], [845, 341], [930, 420], [1020, 392], 64, 120, 60); bez([1020, 392], [1080, 372], [1098, 262], [1126, 258], 120, 46, 40);
  // wound three and a half times round Clotho's wool, then on through her hands
  for (let i = 1; i <= 110; i++) { const t = i / 110, a = -2.6 + t * 22; to(1139 + 1.5 * t - Math.cos(a) * (13 + 5 * Math.sin(Math.PI * Math.min(1, t * 1.15))), 258 + 66 * t + Math.sin(a) * 3.4, 40 + Math.sin(a) * 14); }
  const plate = [[1132.5, 350], [1133, 386], [1152, 402], [1172.5, 420], [1202.5, 440], [1235, 449], [1265, 452.8], [1305, 454], [1345, 451.5], [1378, 445.5], [1405, 438.5], [1425, 432.6], [1436, 432], [1475, 438.4], [1515, 445.6], [1565, 450], [1635, 451.6], [1705, 452.6], [1757, 453.4]];
  const last0 = line.at(-1), pts = [[last0[0], last0[1]], ...plate];
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)], n = 14; for (let j = 1; j <= n; j++) { const t = j / n, f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); to(f(0), f(1), 26); } }
  // even spacing
  const N = 640, len = [0]; for (let i = 1; i < line.length; i++) len.push(len[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1], (line[i][2] - line[i - 1][2]) * 0.4));
  const total = len.at(-1), index = (l) => (l / total) * (N - 1);
  for (let i = 0, k = 0; i < N; i++) { const l = (i / (N - 1)) * total; while (k < len.length - 2 && len[k + 1] < l) k++; const t = clamp((l - len[k]) / (len[k + 1] - len[k] || 1)); node.push([0, 1, 2].map((c) => mix(line[k][c], line[k + 1][c], t))); }
  const [LOOSE, TIED, TIP] = knots.map((k) => index(len[k])), END = N - 1;
  const string = { d: new Float32Array(N * 2), v: new Float32Array(N * 2) }, rope = table(N, 1);

  const ribbon = (n) => { const pos = new Float32Array(n * 6), more = new Float32Array(n * 4), idx = []; for (let i = 0; i < n; i++) { more.set([i, -1, i, 1], i * 4); if (i < n - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('more', new BufferAttribute(more, 2)); g.setIndex(idx); return g; };

  // the ball of thread inside the head
  const B = 2300, wool = table(B, 1);
  { const u = new Vector3(), v = new Vector3(), n = new Vector3(); for (let i = 0; i < B; i++) { const t = i / B, wind = t * 74, k = Math.floor(wind), f = wind - k, a = (q) => n.set(Math.sin(q * 2.399) * Math.sin(q * 0.83 + 0.6), Math.cos(q * 0.83 + 0.6), Math.cos(q * 2.399) * Math.sin(q * 0.83 + 0.6)); a(k + smooth(f)); u.set(0.31, 0.2, 0.93).cross(n).normalize(); v.crossVectors(n, u); const c = Math.cos(f * 6.2832), s = Math.sin(f * 6.2832), r = 34 + 42 * Math.pow(t, 0.6); wool.data.set([r * (u.x * c + v.x * s), r * (u.y * c + v.y * s), r * (u.z * c + v.z * s), 1], i * 4); } }

  // ---- layers, back to front
  const S = { uShade: { value: 0 }, uBurst: { value: 0 }, uSeam: { value: 0 }, uHeart: { value: HOME }, uSpin: { value: 0 }, uPulse: { value: -9 }, uCaps: { value: new Vector3() }, uBar: { value: new Vector2(1757, 2000) } };
  layer(sheet([DESK]), glsl.paperVert, glsl.paperFrag, { ...S, tPaper: T.paper, tType: T.type, tShadow: T.shadow }, 0, { transparent: false });
  layer(sheet([[1090, 224, 1884, 568, 22]], 1, 1), glsl.typeVert, glsl.plateFrag, { tFates: T.fates, tPaper: T.paper }, 1);
  layer(sheet([[230, 76, 930, 776]]), glsl.dialVert, glsl.dialFrag, { ...S, tDial: T.dial }, 2);
  layer(sheet([
    [60, 50, 200, 100, 50], [280, 134, 884, 404, 60], [730, 50, 900, 134, 90], [80, 254, 184, 326, 40], [70, 446, 200, 596, 60], [70, 355, 106, 390, 20], [70, 720, 106, 755, 20], [66, 1090, 130, 1146, 60], [970, 1106, 1020, 1146, 80],
    [922, 58, 982, 254, 80], [922, 284, 982, 494, 80], [922, 506, 982, 700, 80],
    [1080, 16, 1520, 170, 70], [1080, 170, 1520, 206, 50], [1556, 40, 1890, 160, 50], [1086, 208, 1890, 220, 20], [1086, 570, 1890, 614, 34], [1080, 636, 1190, 796, 90], [1190, 636, 1890, 860, 40], [1086, 796, 1186, 846, 34], [1086, 862, 1890, 962, 44], [1086, 964, 1890, 1168, 34],
  ]), glsl.typeVert, glsl.typeFrag, { ...S, tType: T.type }, 3);
  layer(stone, glsl.stoneVert, glsl.stoneFrag, { ...S, tHead: T.head, tPaper: T.paper, tMove: move.uniform, uCount: { value: K } }, 4, { depthTest: true, depthWrite: true, side: DoubleSide });
  const G = { uBall: { value: new Vector4() }, uTurn: { value: new Vector3(0, 0, 1000) } };
  const ball = layer(ribbon(B), glsl.threadVert, glsl.threadFrag, { ...G, tLine: wool.uniform, uPoints: { value: B }, uWide: { value: 6.4 }, uLocal: { value: 1 }, uSpan: { value: new Vector2(0, B) } }, 5, { depthTest: true, depthWrite: true, side: DoubleSide });
  const thread = layer(ribbon(N), glsl.threadVert, glsl.threadFrag, { ...G, tLine: rope.uniform, uPoints: { value: N }, uWide: { value: 3.2 }, uLocal: { value: 0 }, uSpan: { value: new Vector2(LOOSE, TIP) } }, 6, { depthTest: true, side: DoubleSide });
  const mark = (frag, box, more) => layer(sheet([box]), glsl.markVert, frag, { uAt: { value: new Vector4() }, uFace: { value: new Vector2(1, 0) }, ...more }, 7);
  const dot = mark(glsl.dotFrag, [-10, -10, 10, 10]), arrow = mark(glsl.arrowFrag, [-72, -14, 4, 14], { uTail: { value: 0 } }); 
  dot.material.uniforms.uAt.value.set(661.58, 174.92, 66, 1);

  // ---- motion
  let born = 0, cut = 0; const p = {}, t3 = [0, 0, 0];
  const shake = (now, x, y, force) => { for (const q of pieces) { if (q.i === VOID) continue; const dx = q.x - x, dy = q.y - y, d = Math.hypot(dx, dy) || 1, f = force * Math.exp(-d / 260); q.v[0] += (dx / d) * f; q.v[1] -= (dy / d) * f; q.v[2] += f * 1.25; q.w[0] += (-dy / d) * f * 0.006; q.w[1] += (dx / d) * f * 0.006; } };
  return {
    click(now) { hit(150 * U.uSep.value, p); if (p.x > 130 && p.x < 990 && p.y > 90 && p.y < 1150) shake(now, p.x, p.y, 520); },
    calm() { born = null; for (const q of pieces) { q.p.fill(0); q.v.fill(0); q.r.fill(0); q.w.fill(0); } string.d.fill(0); string.v.fill(0); },
    frame(now, dt, V) {
      if (born === 0) born = now;
      const t = born === null ? 0 : (now - born) / 1000, wake = smooth(t / 3), burst = V.burst;
      S.uShade.value = V.shade; S.uBurst.value = burst; S.uSeam.value = V.seam;
      S.uSpin.value = t * 0.018; S.uPulse.value = born === null ? -9 : -2.1 + ((t * 0.62) % 1) * 0 + (t * 1.05) % 6.28318;

      // ---- pieces
      const free = mouse.on && V.run < 0.3;
      if (free) hit(150 * U.uSep.value, p);
      for (const q of pieces) {
        const e = smooth(clamp((burst * 1.55 - q.wait) / 1)), drift = q.loose ? Math.max(e, 0.12 * wake) : e, i4 = q.i * 4;
        // the cursor presses pieces loose; they swing back on a spring
        let gx = 0, gy = 0, gz = 0, ta = 0, tb = 0;
        if (free && q.i !== VOID) {
          const cx = q.x + q.dir[0] * q.reach * e, cy = q.y - q.dir[1] * q.reach * e, dx = cx - p.x, dy = cy - p.y, d = Math.hypot(dx, dy) || 1, w = Math.exp(-(d * d) / (q.loose ? 5200 : 13500));
          gz = 58 * w; gx = (dx / d) * 26 * w; gy = -(dy / d) * 26 * w; ta = (-dy / 110) * 0.34 * w; tb = (dx / 110) * 0.34 * w;
        }
        const k = 46, c = 6.4, g = [gx, gy, gz];
        for (let a = 0; a < 3; a++) { q.v[a] += (k * (g[a] - q.p[a]) - c * q.v[a]) * dt; q.p[a] += q.v[a] * dt; }
        q.w[0] += (k * (ta - q.r[0]) - c * q.w[0]) * dt; q.r[0] += q.w[0] * dt; q.w[1] += (k * (tb - q.r[1]) - c * q.w[1]) * dt; q.r[1] += q.w[1] * dt;
        const bob = Math.sin(t * 0.8 + q.beat) - Math.sin(q.beat), bob2 = Math.cos(t * 0.63 + q.beat * 2) - Math.cos(q.beat * 2), r = q.reach * e;
        if (q.i === VOID) move.data[i4 + 3] = clamp(burst * 3.4) * 1.05;
        move.data[i4] = q.dir[0] * r + q.p[0] + bob2 * 9 * drift; move.data[i4 + 1] = q.dir[1] * r + q.p[1] + bob * (q.loose ? 30 : 11) * drift + (q.loose ? 60 * e : 0); move.data[i4 + 2] = q.dir[2] * r + Math.max(-20, q.p[2]) + bob2 * 8 * drift;
        turn.setFromAxisAngle(q.axis, q.spin * e + (bob * 0.10 + bob2 * 0.06) * drift * (q.loose ? 3 : 1));
        push.set(q.r[0], q.r[1], 0, 1).normalize(); turn.premultiply(push);
        const o = (K + q.i) * 4; move.data[o] = turn.x; move.data[o + 1] = turn.y; move.data[o + 2] = turn.z; move.data[o + 3] = turn.w;
      }
      move.t.needsUpdate = true;

      // ---- thread
      const snip = V.snip, head = mix(TIP, END, V.run) - 9 * snip, tail = mix(LOOSE, 0, smooth(burst * 2.2));
      if (snip > 0.5 && !cut) { cut = 1; for (let i = 0; i < N; i++) { const a = Math.exp(-Math.pow((head - i) / 60, 2)); string.v[i * 2 + 1] -= 420 * a; string.v[i * 2] -= 160 * a; } } else if (snip < 0.4) cut = 0;
      let mx = 0, my = 0, reach = 0; if (mouse.on) { hit(50 * U.uSep.value, p); mx = p.x; my = p.y; reach = 1; }
      const h = Math.min(dt, 0.02) / 3;
      for (let s = 0; s < 3; s++) { for (let i = 0; i < N; i++) {
        const x = i * 2, y = x + 1, hold_ = i < TIED ? 5 + 26 * Math.pow(i < LOOSE ? 0 : (i - LOOSE) / (TIED - LOOSE), 2) : i <= TIP + 1 ? 900 : 34, a = Math.max(0, i - 1) * 2, b = Math.min(N - 1, i + 1) * 2;
        let fx = 0, fy = 0;
        if (reach) { const dx = node[i][0] + string.d[x] - mx, dy = node[i][1] + string.d[y] - my, d2 = dx * dx + dy * dy; if (d2 < 2200) { const d = Math.sqrt(d2) || 1, f = 2600 * (1 - d / 47); fx = (dx / d) * f; fy = (dy / d) * f; } }
        string.v[x] += (5200 * (string.d[a] + string.d[b] - 2 * string.d[x]) - hold_ * string.d[x] - 2.6 * string.v[x] + fx) * h; string.v[y] += (5200 * (string.d[a + 1] + string.d[b + 1] - 2 * string.d[y]) - hold_ * string.d[y] - 2.6 * string.v[y] + fy) * h;
        if (Math.abs(i - TIED) < 0.6 || i >= END - 1) { string.v[x] = string.v[y] = string.d[x] = string.d[y] = 0; }
      } for (let i = 0; i < N * 2; i++) string.d[i] += string.v[i] * h; }
      for (let i = 0; i < N; i++) {
        const l = clamp((TIED - i) / (TIED - LOOSE), 0, 1.6), sway = l * l * wake, n = node[i], slack = snip * 16 * Math.sin(Math.PI * clamp((i - (END - 170)) / 170)) * (i > END - 170 ? 1 : 0);
        rope.data[i * 4] = n[0] + clamp(string.d[i * 2], -60, 60) + Math.sin(t * 1.35 + l * 1.4) * 5.5 * sway - Math.sin(l * 1.4) * 5.5 * sway; rope.data[i * 4 + 1] = n[1] + clamp(string.d[i * 2 + 1], -60, 60) + slack; rope.data[i * 4 + 2] = n[2];
      }
      rope.t.needsUpdate = true;
      thread.material.uniforms.uSpan.value.set(tail, head);
      const px = ctx.H * ctx.dpr; G.uTurn.value.set(V.run * 21 + t * 0.12, V.run * 9 + 0.4, px);

      const hx = U.uHome.value, z = (HEART[2] + 40) * U.uSep.value, f = z / hx.z; HOME.set(mix(HEART[0], hx.x, f) - 960, 600 - mix(HEART[1], hx.y, f), z);
      G.uBall.value.set(HOME.x, HOME.y + Math.sin(t * 0.9) * 5, HOME.z, 1); ball.visible = burst > 0.01; ball.material.uniforms.uSpan.value.set(0, B * V.ball * (1 - 0.35 * V.run));

      // ---- its end: an arrow on the thread, then cut loose and falling on to "rm -rf /"
      const A = arrow.material.uniforms, i = clamp(Math.floor(head), 1, N - 2), q = (k) => [rope.data[k * 4], rope.data[k * 4 + 1], rope.data[k * 4 + 2]], a = q(i - 1), b = q(i + 1);
      if (snip < 0.5) {
        const fx = head - i, back = V.fall > 1.7 ? 1 - ramp(V.run, 0.5, 0.9) : 1; let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
        // at rest it sits exactly where the poster has it
        const r = 1 - ramp(V.run, 0, 0.012); if (r > 0) { dx = mix(dx, 0.6496, r); dy = mix(dy, 0.7603, r); d = Math.hypot(dx, dy); dx /= d; dy /= d; }
        t3[0] = mix(mix(q(i)[0], b[0], fx) + dx * 13, 799.89, r); t3[1] = mix(mix(q(i)[1], b[1], fx) + dy * 13, 279.9, r); t3[2] = q(i)[2] + 2;
        A.uAt.value.set(t3[0], t3[1], t3[2], back); A.uFace.value.set(dx, dy); A.uTail.value = 0;
      } else {
        const f = clamp(V.fall), g = f * f, bounce = V.fall > 1 ? Math.abs(Math.sin(clamp((V.fall - 1) / 0.35) * Math.PI)) * 12 : 0, w = 0.02 + g * 5.6 + Math.sin(f * 9) * 0.35 * f;
        A.uAt.value.set(1772 - 15 * f, mix(454, 1112, g) - bounce, mix(28, 60, Math.sin(f * 3.14)), 1 - ramp(V.bar, 0.12, 0.7)); A.uFace.value.set(Math.cos(w), Math.sin(w)); A.uTail.value = 1;
      }
      S.uBar.value.set(1757, V.bar > 0.999 ? 5000 : V.bar * 690);
      S.uCaps.value.set(ramp(V.run, 0.42, 0.5), ramp(V.run, 0.68, 0.74), ramp(V.run, 0.95, 1)).multiplyScalar(V.fall > 1.7 ? ramp(V.run, 0.5, 0.95) : 1);
    },
  };
}

export default { art: { paper: ['paper.avif'], type: ['type.avif'], head: ['head.avif'], fates: ['fates.avif'], dial: ['dial.avif'], shadow: ['shadow.png', 'field'], shards: ['shards.bin', 'bytes'] }, wide: WIDE, tall: TALL, phone: PHONE, next: NEXT, background: 0x0d0c0b, build };

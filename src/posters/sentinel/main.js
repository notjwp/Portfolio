// The Sentinel: Argus, whose eyes all follow you. Snakes crawl out of the picture and over the page, and nothing gets past him.
import { BufferGeometry, BufferAttribute, Vector2, Vector4, DoubleSide } from 'three';
import { ease, clamp, mix, smooth, ramp, rand, RAD } from '../lib/stage.js';
import * as glsl from './shaders.js';
import { WIDE, TALL, PHONE, NEXT, BEAT } from './story.js';
import { PATH, layPaths, skin } from './snakes.js';
import eyes from './eyes.json';
import { DESK } from '../lib/leaf.js';

const S = 0.8203125, FIG = [926, 136], PLT = [470, 36], PS = 382 / 1023;

function build({ U, T, raw, layer, table, mouse, hit, small }) {
  const n0 = () => ({ value: 0 }), uShade = n0(), uSpin = n0(), uTilt = n0(), uStir = n0(), uAlive = n0(), uFlat = n0(), uSettle = n0(), uRear = n0(), uSight = n0(), depth = raw.depth;
  const uGaze = { value: new Vector4(1340.9, 225.6, -1e4, 0) }, uTap = { value: new Vector4(0, 0, -1e4, 0) }, uBar = { value: new Vector2(2000, 0) };
  const own = { uShade, uSpin, uTilt, uStir, uAlive, uGaze, uTap, uBar };
  // the relief is read once, then baked into the mesh
  const relief = (() => {
    const c = Object.assign(document.createElement('canvas'), { width: depth.width, height: depth.height }), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(depth, 0, 0);
    const px = x.getImageData(0, 0, depth.width, depth.height).data, w = depth.width, h = depth.height;
    return (u, v) => {
      const fx = clamp(u * w - 0.5, 0, w - 1.001), fy = clamp(v * h - 0.5, 0, h - 1.001), ix = fx | 0, iy = fy | 0, a = fx - ix, b = fy - iy, g = (i, j) => px[(j * w + i) * 4] / 255;
      return (g(ix, iy) * (1 - a) + g(ix + 1, iy) * a) * (1 - b) + (g(ix, iy + 1) * (1 - a) + g(ix + 1, iy + 1) * a) * b;
    };
  })();
  const sheet = (rects, cols = 1, rows = 1, extra) => {
    const pos = [], add = [], idx = [];
    for (const [x0, y0, x1, y1, z = 0] of rects) {
      const base = pos.length / 3;
      for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const u = i / cols, v = j / rows; pos.push(x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, 0); add.push(extra ? extra(u, v) : z); }
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = base + j * (cols + 1) + i, b = a + cols + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute(extra ? 'relief' : 'depth', new BufferAttribute(new Float32Array(add), 1)); g.setIndex(idx); return g;
  };

  // ---- eyes: each set keeps per-eye numbers in a tiny texture the shaders read
  const eyeSet = (list, w, rows) => { const { data, t } = table(w, rows); return { list, data, t, w }; };
  const mind = (e) => ({ ...e, ox: 0, oy: 0, blink: 0, t0: -1, len: 1, shut: 0, quick: rand(7, 15) });
  const drawn = (spec, org, scale) => {
    const set = eyeSet(spec.eyes.map((e) => {
      const [cx, cy, r] = e.i, amp = e.amp ?? 1, w = Math.abs(e.R[0] - e.L[0]), h = e.B[1] - e.T[1];
      return mind({ x: org[0] + cx * scale, y: org[1] + cy * scale, r: r * scale, maxX: amp * Math.max(r * 0.35, Math.min(w / 2 - r * 0.72, r * 1.15)), maxY: amp * Math.min(h * 0.2, r * 0.5) });
    }), spec.eyes.length, 2);
    spec.eyes.forEach((e, i) => set.data.set([...e.i, e.red ? 1 : 0], i * 4)); return set;
  };
  const argus = drawn(eyes.figure, FIG, S), snakes = drawn(eyes.plate, PLT, PS);
  const ring = eyeSet(Array.from({ length: 36 }, (_, i) => mind({ a: i * 10 * RAD, r: 5, maxX: 6.5, maxY: 2.6 })), 36, 1);
  for (const e of argus.list) { const u = (e.x - FIG[0]) / 840, v = (e.y - FIG[1]) / 1050; e.z = 190 * (0.3 + 0.7 * smooth((1190 - e.y) / 550)) + 135 * relief(u, v); }

  // ---- layers, back to front
  layer(sheet([DESK]), glsl.paperVert, glsl.paperFrag, { ...own, tPaper: T.paper, tType: T.type, tHalo: T.halo, tShadow: T.shadow }, 0, { transparent: false });
  layer(sheet([
    [900, 58, 1064, 98, 60], [950, 258, 1058, 326, 60], [900, 453, 1018, 576, 80], [900, 1076, 980, 1144, 70],
    [904, 358, 934, 386, 25], [904, 842, 934, 870, 25], [1758, 374, 1786, 402, 25],
    [1756, 60, 1806, 246, 120], [1756, 440, 1806, 598, 120], [1756, 730, 1806, 902, 120], [1804, 1112, 1848, 1144, 100], [1554, 124, 1702, 174, 130],
    [58, 256, 446, 516, 45], [464, 517, 854, 544, 40], [158, 556, 858, 864, 55], [58, 724, 150, 794, 40], [58, 28, 446, 255, 75], [56, 558, 148, 716, 110],
    [58, 870, 858, 902, 70], [58, 922, 858, 1043, 80], [58, 1075, 858, 1158, 80], [58, 1043, 858, 1075, 108],
  ]), glsl.typeVert, glsl.typeFrag, { ...own, tType: T.type }, 1);
  const ink = (spec, org, scale, art, id, lid, set, clip, o) => ({
    ...own, tPaper: T.paper, tInk: art, tId: id, tLid: lid, tEyes: { value: set.t },
    uOrg: { value: new Vector2(...org) }, uArt: { value: new Vector2(spec.w, spec.h) }, uClip: { value: new Vector4(...clip) },
    uScale: { value: scale }, uCount: { value: set.w }, uFrame: { value: o.frame }, uBase: { value: o.base }, uRelief: { value: o.relief }, uLean: { value: o.lean }, uTime: U.uTime,
  });
  layer(sheet([[468, 34, 854, 516]], 1, 1, () => 0), glsl.inkVert, glsl.inkFrag, ink(eyes.plate, PLT, PS, T.plate, T.plateId, T.plateLid, snakes, [469, 35, 853, 514.5], { frame: 1, base: 95, relief: 0, lean: 0 }), 2);
  layer(sheet([[-256, -256, 256, 256]]), glsl.haloVert, glsl.haloFrag, { ...own, tHalo: T.halo, tEyes: { value: ring.t }, uNear: { value: 0 } }, 3);
  const near = layer(sheet([[-256, -256, 256, 256]]), glsl.haloVert, glsl.haloFrag, { ...own, tHalo: T.halo, tEyes: { value: ring.t }, uNear: { value: 1 } }, 5, { depthTest: true });
  layer(sheet([[926, 136, 1766, 1186]], small ? 72 : 120, small ? 90 : 150, relief), glsl.inkVert, glsl.inkFrag,
    ink(eyes.figure, FIG, S, T.figure, T.figureId, T.figureLid, argus, [880, 36, 1884, 1164], { frame: 0, base: 190, relief: 135, lean: 1 }), 4, { depthTest: true, depthWrite: true });
  depth.close();

  // ---- the snakes, their shadows, and the looks that follow them
  const laid = table(...PATH), paths = layPaths(laid.data); laid.t.needsUpdate = true;
  const life = { ...own, tPath: laid.uniform, uFlat, uSettle, uRear, uSnake: { value: paths.map((s) => new Vector4(-1e4, s.l, s.r, s.total)) } }, uHeads = { value: paths.map(() => new Vector4()) };
  const trail = layer(skin(small, true), glsl.trailVert, glsl.trailFrag, life, 0.5, { side: DoubleSide }), snakes5 = layer(skin(small), glsl.snakeVert, glsl.snakeFrag, life, 6, { depthTest: true, depthWrite: true, side: DoubleSide });
  const looks = (() => {
    const pos = [], bit = [], idx = [];
    argus.list.forEach((e, i) => { const b = pos.length / 3, own = Math.random(); for (const t of [0, 1]) for (const s of [-1, 1]) { pos.push(e.x, e.y, e.z); bit.push(t, s, i % 5, own); } idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); });
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('bit', new BufferAttribute(new Float32Array(bit), 4)); g.setIndex(idx);
    return layer(g, glsl.lookVert, glsl.lookFrag, { ...own, uHeads, uSight }, 7, { side: DoubleSide });
  })();
  const heads = paths.map(() => [0, 0, 0, 0]), on = (p, [a, b]) => ramp(p, a, b), steady = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * 0.55 + smooth(t) * 0.45; };
  let tapAt = -1e9, was = 0;
  // everything that happens on the page, straight from how far the scroll is
  const act = (p, now) => {
    const { drain, crawl, sight, orbit, gaze, flee, flat, settle } = BEAT, busy = p > crawl[0] && p < settle[1];
    uBar.value.set(p < drain[0] ? 2000 : mix(858, 40, on(p, drain)), on(p, settle)); uStir.value = on(p, drain) * (1 - ramp(p, gaze[0], gaze[1]));
    uTilt.value = ramp(p, orbit[0], orbit[1]) * (1 - ramp(p, orbit[2], orbit[3])); near.visible = uTilt.value > 0.001;
    const far = clamp((p - gaze[0]) / (gaze[1] - gaze[0])) * 2600; uGaze.value.z = far > 0 ? far : -1e4; uGaze.value.w = far > 0 ? 1 - ramp(far, 1200, 2100) : 0;
    const t = (now - tapAt) / 900; uTap.value.z = t < 1 ? 60 + 620 * (1 - (1 - t) ** 2) : -1e4; uTap.value.w = t < 1 ? 1 - t : 0;
    trail.visible = snakes5.visible = busy; uFlat.value = on(p, flat); uSettle.value = on(p, settle); uRear.value = ramp(p, 0.34, 0.41) * (1 - ramp(p, flee[0], flee[0] + 0.03));
    uSight.value = on(p, sight); looks.visible = p > sight[0] && p < gaze[1];
    if (busy) paths.forEach((s, i) => {
      const from = mix(crawl[0], crawl[1], s.from * 0.5), upto = s.stop * steady(p, from, crawl[1]), head = i ? upto : upto + (s.total - s.stop) * steady(p, flee[0], flee[1]);
      life.uSnake.value[i].x = head > 0 ? head : -1e4; const h = s.point(head, heads[i]), z = h[2] * U.uSep.value + h[3], k = z / U.uHome.value.z, gone = clamp((far - Math.hypot(h[0] - 1340.9, h[1] - 225.6)) / 160);
      uHeads.value[i].set(mix(h[0], U.uHome.value.x, k) - 960, 600 - mix(h[1], U.uHome.value.y, k), z, 1 - gone);
    });
    if ((was - 0.03) * (p - 0.03) < 0 && p > was) wave(now); was = p;
    return busy;
  };

  // ---- blinking
  const shut = (e, now, len = rand(260, 360), wait = 0) => { if (e.t0 < 0) { e.t0 = now + wait; e.len = len; } };
  const wave = (now) => { for (const e of argus.list) shut(e, now, 380, (e.y - 170) * 0.9 + rand(0, 60)); };
  const lid = (e, now, dt, held) => {
    e.shut += ((held ? 1 : 0) - e.shut) * ease(dt, held ? 22 : 9); let b = 0;
    if (e.t0 >= 0) { const t = (now - e.t0) / e.len; if (t >= 1) e.t0 = -1; else if (t > 0) b = t < 0.34 ? smooth(t / 0.34) : t < 0.46 ? 1 : 1 - smooth((t - 0.46) / 0.54); }
    e.blink = Math.max(b, e.shut < 0.004 ? 0 : e.shut);
  };
  let nextBlink = 0, nextRing = 0, nextPlate = 0, nextWave = 0;

  // ---- where they look when nobody is moving the cursor
  const sights = [null, { x: 330, y: 1059 }, null, { x: 240, y: 140 }, { x: 1700, y: 140 }, { x: 660, y: 280 }, null, { x: 1342, y: 1500 }], p = { x: 0, y: 0 };
  let sight = null, nextSight = 0, beat = 0;
  const look = (e, tx, ty, dt, maxX, maxY) => {
    // near things pull less than far ones
    const d = Math.hypot(tx, ty) || 1, g = d / (d + 70), k = ease(dt, e.quick);
    e.ox += ((tx / d) * g * maxX * 1.12 - e.ox) * k; e.oy += ((ty / d) * g * maxY * 1.12 - e.oy) * k;
  };

  return {
    calm() { nextBlink = nextRing = nextPlate = nextWave = nextSight = 1e15; sight = null; beat = 0; tapAt = -1e9; uAlive.value = 0; for (const s of [argus, ring, snakes]) for (const e of s.list) { e.t0 = -1; e.shut = e.blink = e.ox = e.oy = 0; } },
    // a click sends a ring over the page, and every eye blinks as it goes by
    click(now) { const q = hit(40 * U.uSep.value, {}); uTap.value.x = q.x; uTap.value.y = q.y; tapAt = now; for (const e of argus.list) shut(e, now, 300, Math.hypot(e.x - q.x, e.y - q.y) * 0.75); },
    frame(now, dt, V) {
      const hunt = act(V.p, now), far = uGaze.value.z; uAlive.value = V.shade * (1 - clamp(V.door * 4));
      const idle = !mouse.on || now - mouse.at > 3000, free = !idle, code = V.code; uShade.value = V.shade;
      if (!nextWave) nextWave = now + 800;
      // the halo turns one eye at a time, so the red one always lands under "reads line 43"
      beat += (dt / 5.2) * (1 + 13 * uTilt.value); const step = Math.floor(beat), part = smooth((beat - step - 0.42) / 0.58), red = ((-3 - step) % 36 + 36) % 36, nextRed = (red + 35) % 36; uSpin.value = (step + part) * 10 * RAD;

      if (now > nextBlink) { shut(argus.list[(Math.random() * argus.list.length) | 0], now); nextBlink = now + rand(120, 620); }
      if (now > nextRing) { shut(ring.list[(Math.random() * 36) | 0], now); nextRing = now + rand(300, 1100); }
      if (now > nextPlate) { shut(snakes.list[(Math.random() * snakes.list.length) | 0], now); nextPlate = now + rand(500, 1800); }
      if (now > nextWave) { wave(now); nextWave = now + rand(11000, 17000); }

      if (idle && now > nextSight) { sight = sights[(Math.random() * sights.length) | 0]; nextSight = now + rand(1500, 3200); }
      const lit = (e) => { const d = (far - Math.hypot(e.x - 1340.9, e.y - 225.6)) / 520; return d > 0 && d < 1.6 ? Math.min(1, d * 9) * smooth((1.6 - d) / 0.7) : 0; };
      const aim = (e, z, i) => {
        if (hunt && V.p > 0.07 && uSettle.value < 0.5) { const h = heads[uHeads.value[i % 5].w > 0.5 ? i % 5 : 0]; return [h[0] - e.x, h[1] - e.y]; }
        if (code > 0.35) return [330 - e.x, 1059 - e.y];
        if (free) { hit(z, p); return [p.x - e.x, p.y - e.y]; }
        return sight ? [sight.x - e.x, sight.y - e.y] : [0, 0];
      };
      for (const [set, z0] of [[argus, 0], [snakes, 95]]) {
        const n = set.w * 4;
        set.list.forEach((e, i) => {
          const into = set === argus && i === 0 && V.door > 0.02;   // the way through: looking straight at you, and not blinking
          const [tx, ty] = into ? [0, 0] : aim(e, (z0 || e.z) * V.sep, i), held = !into && !hunt && free && code < 0.35 && Math.hypot(tx, ty) < e.r * 1.25;
          if (held) look(e, 0, 0.001, dt, e.maxX, e.maxY); else look(e, tx, ty, dt, e.maxX, e.maxY);
          if (into) e.t0 = -1; lid(e, now, dt, held); set.data[n + i * 4] = e.ox; set.data[n + i * 4 + 1] = e.oy; set.data[n + i * 4 + 2] = e.blink; set.data[n + i * 4 + 3] = lit(e);
        });
        set.t.needsUpdate = true;
      }
      ring.list.forEach((e, i) => {
        const a = e.a + uSpin.value, c = Math.cos(a), s = Math.sin(a); e.x = 1342 + 231 * c; e.y = 294 + 231 * s;
        const [tx, ty] = aim(e, 130 * V.sep, i), held = !hunt && free && code < 0.35 && Math.hypot(tx, ty) < 8;
        look(e, held ? 0 : c * tx + s * ty, held ? 0.001 : -s * tx + c * ty, dt, e.maxX, e.maxY); lid(e, now, dt, held);
        const w = i === red ? 1 - part : i === nextRed ? part : 0;
        ring.data[i * 4] = e.ox; ring.data[i * 4 + 1] = e.oy; ring.data[i * 4 + 2] = e.blink; ring.data[i * 4 + 3] = Math.max(smooth(w * 2 - 1), lit(e));
      });
      ring.t.needsUpdate = true;
    },
  };
}

export default { art: { paper: ['paper.avif'], type: ['type.avif'], figure: ['figure.avif'], figureId: ['figure-id.png', 'id'], figureLid: ['figure-lid.png', 'field'], shadow: ['figure-shadow.png', 'field'], plate: ['plate.avif'], plateId: ['plate-id.png', 'id'], plateLid: ['plate-lid.png', 'field'], halo: ['halo.avif'], depth: ['figure-depth.png', 'image'] }, wide: WIDE, tall: TALL, phone: PHONE, next: NEXT, background: 0x0a0907, build };

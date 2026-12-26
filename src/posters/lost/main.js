// 404: a complete temple that is not there. Come near a stone and it lets go and turns round, and it is hollow. The roof does not need the columns. Touch the way back and all of it
// falls to the ground; leave it alone and it puts itself together again, just as sure of itself as before.
import { DoubleSide, BackSide, Quaternion, Vector3, Vector4, Vector2 } from 'three';
import { ease, clamp, rand } from '../lib/stage.js';
import { pin } from '../lib/pin.js';
import * as glsl from './shaders.js';
import { WIDE, TALL, PLACE } from './story.js';
import { STONES, stones, shadows, plan } from './shapes.js';
import './lost.css';
import { DESK } from '../lib/leaf.js';

// the way back is a real link, written in src/pages/404.astro: there from the first moment and also when nothing else works
const way = document.querySelector('#way a');

const N = STONES.length, HOME = 0, WAIT = 1, BACK = 2, LOOSE = 3, SHOW = 4, FALL = 5, G = 2700;
const Q = new Quaternion(), E = new Vector3(), A = new Vector3(), B = new Vector3(), C = new Vector3(), n = new Vector3(), J = new Vector3(), I = new Quaternion();

function build(ctx) {
  const { U, T, sheet, layer, table, mouse, hit, small } = ctx, n0 = (v = 0) => ({ value: v }), pose = table(3, N);
  const S = { tPaper: T.paper, tTemple: T.temple, tCarved: T.carved, tPose: pose.uniform, uAt: n0(new Vector3()), uGround: n0(new Vector2()), uDeep: n0(1), uMid: { value: Array.from({ length: 96 }, (_, i) => { const s = STONES[i]; return s ? new Vector4(s.x, s.y, s.w, s.h) : new Vector4(); }) } };
  layer(sheet([DESK]), glsl.flatVert, glsl.paperFrag, { ...S, tType: T.type }, 0, { transparent: false }); layer(plan(), glsl.planVert, glsl.planFrag, S, 1, { side: DoubleSide });
  const words = layer(sheet([[0, 0, 1, 1]]), glsl.typeVert, glsl.typeFrag, { ...S, tType: T.type, uBox: n0(new Vector4(0, 0, 1920, 1200)) }, 2), wordsTall = layer(sheet([[0, 0, 1, 1]]), glsl.typeVert, glsl.typeFrag, { ...S, tType: T.typeTall, uBox: n0(new Vector4(660, 0, 1260, 940)) }, 2);
  layer(shadows(), glsl.shadowVert, glsl.shadowFrag, S, 3, { side: DoubleSide }); layer(stones(), glsl.stoneVert, glsl.stoneFrag, S, 4, { depthTest: true, depthWrite: true, side: BackSide });   // the drawing counts y downwards, which turns every face over

  // ---- the stones as bodies: place, speed, turn, spin. y goes up here, and the ground is the one line it is on the poster, however far a stone lies from the page
  const all = STONES.map((s) => ({ s, p: new Vector3(), v: new Vector3(), q: new Quaternion(), w: new Vector3(), home: new Vector3(), half: new Vector3(), to: new Vector3(), tq: new Quaternion(), px: 0, py: 0, k: 1, state: HOME, at: 0, rate: 6, near: false, still: true }));
  let laid = '', at = PLACE.wide, hz = 2239, ground = 429, born = 0, down = false, want = false, until = 0, idleAt = 0, gold = 0, dirty = true, touched = -1e9; const spot = {}, finger = matchMedia('(hover: none)').matches;   // a finger that has gone away still counts as being there after a tap, so it only counts for a moment
  const lay = () => {
    const key = `${ctx.tall}|${U.uHome.value.z.toFixed(1)}`; if (key === laid) return; laid = key; at = ctx.tall ? PLACE.tall : PLACE.wide; hz = U.uHome.value.z; ground = at.ground - 600; const [x0, y0, k] = at.at; S.uAt.value.set(x0, y0, k); S.uDeep.value = k / 0.96; S.uGround.value.x = at.ground; words.visible = !ctx.tall; wordsTall.visible = ctx.tall;
    for (const b of all) { const { s } = b, z = s.out * S.uDeep.value, f = z / hz; b.px = x0 + s.x * k; b.py = y0 + s.y * k; b.k = k * (1 - f); b.home.set(b.px * (1 - f) + 960 * f - 960, 600 - b.py * (1 - f) - 600 * f, z / 2); b.half.set(s.w * b.k, s.h * b.k, z / 2); if (b.state === HOME) { b.p.copy(b.home); b.q.identity(); } } dirty = true;
  };
  const go = (b, state, now) => { b.state = state; b.at = now; b.still = false; };
  const back = (b, now, wait) => { b.state = WAIT; b.at = now + wait; b.to.copy(b.home); b.tq.identity(); b.rate = 6.4; };
  // everything at once: from above, course by course from the ground up
  const rise = (now) => { for (const b of all) { b.p.set(b.home.x + rand(-240, 240), 700 + rand(0, 260) + b.s.row * 30, rand(160, 620)); b.v.set(0, 0, 0); b.w.set(0, 0, 0); b.q.set(rand(-1, 1), rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(); back(b, now, b.s.row * 95 + rand(0, 160)); b.hidden = true; } };
  const fall = (now) => { for (const b of all) { go(b, FALL, now + (b.s.row < 3 ? 60 : b.s.row > 7 ? rand(60, 200) : rand(0, 120))); b.hidden = false; b.v.multiplyScalar(0.3).add(A.set(b.home.x * 0.32 + rand(-120, 120), rand(-60, 130), rand(30, 420)).multiplyScalar(S.uDeep.value)); b.w.add(A.set(rand(-3, 3), rand(-2.4, 2.4), rand(-2.6, 2.6))); } };

  // the ground pushes back at every corner that is in it
  const inv = (b, v) => { Q.copy(b.q).invert(); v.applyQuaternion(Q); const { x, y, z } = b.half; v.x *= 3 / (y * y + z * z); v.y *= 3 / (x * x + z * z); v.z *= 3 / (x * x + y * y); return v.applyQuaternion(b.q); };
  const push = (b, j) => { b.v.add(j); b.w.add(inv(b, B.copy(A).cross(j))); };
  const land = (b, now) => {
    n.set(0, 1, -ground / hz); const len = n.length(); n.divideScalar(len); let deep = 0; const reach = b.half.length(); if ((b.p.y + ground - (ground * b.p.z) / hz) / len > reach) return;
    for (let i = 0; i < 8; i++) {
      A.set(i & 1 ? b.half.x : -b.half.x, i & 2 ? b.half.y : -b.half.y, i & 4 ? b.half.z : -b.half.z).applyQuaternion(b.q); const d = (b.p.y + A.y + ground - (ground * (b.p.z + A.z)) / hz) / len; if (d >= 0) continue; deep = Math.min(deep, d);
      const speed = () => C.copy(b.w).cross(A).add(b.v), mass = (d) => { E.copy(A).cross(d); inv(b, E); return 1 / (1 + E.cross(A).dot(d)); }, vn = speed().dot(n); if (vn >= 0) continue;
      const j = -(vn < -170 ? 1.24 : 1) * vn * mass(n); push(b, J.copy(n).multiplyScalar(j)); speed().addScaledVector(n, -C.dot(n)); const slip = C.length(); if (slip > 0.01) { C.divideScalar(slip); const t = C.clone(), f = Math.min(0.62 * j, slip * mass(t)); push(b, J.copy(t).multiplyScalar(-f)); }
    }
    if (deep < 0) {
      b.p.addScaledVector(n, -deep * 0.7); const old = clamp((now - b.at - 1100) / 1600); b.v.multiplyScalar(0.985 - old * 0.09); b.w.multiplyScalar(0.965 - old * 0.09);
      // nothing stays standing on its end: the longest side always comes down flat
      const { x, y, z } = b.half; A.set(x >= y && x >= z ? 1 : 0, y > x && y >= z ? 1 : 0, z > x && z > y ? 1 : 0).applyQuaternion(b.q); if (A.y < 0) A.negate(); if (A.y > 0.16) { C.set(A.x || 0.01, 0, A.z); if (C.lengthSq() < 1e-3) C.set(b.home.x < 0 ? -1 : 1, 0, 0); b.w.addScaledVector(E.copy(A).cross(C.normalize()), 0.16 + old * 0.3); }
    }
  };
  const step = (b, now, dt) => {
    if (b.state === HOME) return; if (b.state === WAIT) { if (now < b.at) { if (b.hidden) return; b.v.multiplyScalar(1 - 3 * dt); b.w.multiplyScalar(1 - 2 * dt); if (b.p.y > -ground + 60) b.p.addScaledVector(b.v, dt); return; } b.state = BACK; b.hidden = false; }
    if (b.state === FALL) { if (now < b.at || b.still) return; b.v.y -= G * S.uDeep.value * dt; if (b.p.z < b.half.z + 8) { b.v.z = Math.abs(b.v.z) * 0.4; b.p.z = b.half.z + 8; } }
    else if (b.state === LOOSE) { b.v.multiplyScalar(Math.exp(-1.5 * dt)); b.w.multiplyScalar(Math.exp(-0.35 * dt)); if (b.p.z > 430) b.v.z -= 900 * dt; if (b.p.z < 90) b.v.z += 700 * dt; b.v.addScaledVector(A.copy(b.home).sub(b.p).setZ(0), 0.5 * dt); if (now > b.at) { back(b, now, 0); b.rate = 4.6; } }
    else {   // on its way to a place it knows
      const r = b.rate; b.v.addScaledVector(A.copy(b.to).sub(b.p), r * r * dt).multiplyScalar(1 / (1 + 2 * r * dt)); Q.copy(b.q).invert().premultiply(b.tq); if (Q.w < 0) Q.set(-Q.x, -Q.y, -Q.z, -Q.w); const a = 2 * Math.acos(clamp(Q.w)), l = Math.sqrt(Math.max(1e-12, 1 - Q.w * Q.w)); A.set(Q.x, Q.y, Q.z).multiplyScalar(a / l || 0); if (a < 1e-4) A.set(0, 0, 0); b.w.addScaledVector(A, r * r * dt).multiplyScalar(1 / (1 + 2 * r * dt));
      if (b.state === SHOW && now > b.at) { back(b, now, 0); b.rate = 3.8; }
      if (b.state === BACK && b.p.distanceToSquared(b.home) < 0.09 && a < 0.004 && b.v.lengthSq() < 9) { b.state = HOME; b.p.copy(b.home); b.q.identity(); b.v.set(0, 0, 0); b.w.set(0, 0, 0); return; }
    }
    b.p.addScaledVector(b.v, dt); const w = b.w.length(); if (w > 1e-5) b.q.premultiply(I.setFromAxisAngle(A.copy(b.w).divideScalar(w), w * dt)).normalize();
    if (b.state === FALL) { land(b, now); b.quiet = b.v.lengthSq() < 500 && b.w.lengthSq() < 0.06 ? (b.quiet ?? 0) + dt : 0; if (b.quiet > 0.25) b.still = true; }
  };

  let over = false; const ask = () => { want = over || document.activeElement === way; }; way.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { over = true; ask(); } }); way.addEventListener('pointerleave', () => { over = false; ask(); }); way.addEventListener('focus', ask); way.addEventListener('blur', () => { want = over; });

  return {
    calm() { born = null; want = down = false; until = 0; gold = 0; lay(); for (const b of all) { b.state = HOME; b.hidden = false; b.p.copy(b.home); b.q.identity(); b.v.set(0, 0, 0); b.w.set(0, 0, 0); } dirty = true; },
    all, get down() { return down; }, set want(v) { want = v; },   // for the tests
    // a click anywhere on the picture has the same effect as going for the way back, for a moment
    click(now) { if (born === null || over) return; until = now + 2900; },
    frame(now, dt, V) {
      lay(); if (born === 0) { born = now; rise(now + 150); idleAt = now + 5200; }
      const still = born === null, fallen = !still && (want || now < until); if (fallen !== down) { down = fallen; if (down) fall(now); else for (const b of all) { b.quiet = 0; back(b, now, b.s.row * 75 + rand(0, 140)); } idleAt = now + 4500; }
      gold += ((down ? 1.06 : 0) - gold) * ease(dt, down ? 5 : 4); S.uGround.value.y = gold < 0.004 ? 0 : gold;

      if (!still && !down) {
        // ---- whatever you look at closely lets go
        const R = 62 * (ctx.tall ? 0.8 : 1), on = mouse.on && now - born > 2300 && !(finger && now - mouse.at > 1200); if (on) { hit(90, spot); let any = false;
          for (const b of all) { if (b.state === WAIT || b.hidden) continue; const dx = Math.max(Math.abs(spot.x - b.px) - b.s.w * at.at[2], 0), dy = Math.max(Math.abs(spot.y - b.py) - b.s.h * at.at[2], 0), close = dx * dx + dy * dy < R * R; if (!close) continue; any = true;
            if (b.state !== LOOSE) { const ax = b.p.x - (spot.x - 960), ay = b.p.y - (600 - spot.y), l = Math.hypot(ax, ay) || 1, k = S.uDeep.value; go(b, LOOSE, 0); b.v.add(A.set((ax / l) * rand(60, 190) * k, (ay / l) * rand(50, 160) * k, rand(260, 560) * k)); b.w.set(rand(-0.9, 0.9), (Math.random() < 0.5 ? -1 : 1) * rand(1.5, 2.8), rand(-0.6, 0.6)); } b.at = now + rand(700, 1500); }
          if (any) touched = now; }
        // ---- left alone, a stone sometimes gives itself away
        if (now > idleAt && now - touched > 2600) { const calm = all.filter((b) => b.state === HOME && b.s.row > 2); if (calm.length > N * 0.6) { const b = calm[Math.floor(Math.random() * calm.length)], s = Math.random() < 0.5 ? -1 : 1, k = S.uDeep.value; go(b, SHOW, now + 2300); b.rate = 3; b.to.set(b.home.x + s * 26 * k, b.home.y - 14 * k, 330 * k); b.tq.setFromAxisAngle(A.set(0.06, 1, 0).normalize(), s * 2.78); } idleAt = now + (small ? 2300 : 2900); }
      }
      let moving = dirty; const n_ = Math.max(1, Math.ceil(dt / 0.0055)), h = dt / n_; if (!still) for (const b of all) if (b.state !== HOME && !(b.state === FALL && b.still)) { moving = true; for (let i = 0; i < n_; i++) step(b, now, h); }
      if (moving) { const d = pose.data; all.forEach((b, i) => { const o = i * 12, { x, y, z, w } = b.q, H = b.half; d[o] = b.p.x; d[o + 1] = b.hidden ? 9e4 : b.p.y; d[o + 2] = b.p.z; d[o + 3] = b.k; d[o + 4] = x; d[o + 5] = y; d[o + 6] = z; d[o + 7] = w;
        d[o + 8] = Math.abs(1 - 2 * (y * y + z * z)) * H.x + Math.abs(2 * (x * y - z * w)) * H.y + Math.abs(2 * (x * z + y * w)) * H.z; d[o + 9] = Math.abs(2 * (x * y + z * w)) * H.x + Math.abs(1 - 2 * (x * x + z * z)) * H.y + Math.abs(2 * (y * z - x * w)) * H.z; d[o + 10] = Math.max(b.p.z - H.z * 0.4, 0); d[o + 11] = b.hidden || b.s.row < 3 && b.state === HOME ? 0 : 1; }); pose.t.needsUpdate = true; dirty = false; }
      pin(way, ctx, at.button[0], at.button[1], 0, 1);
    },
  };
}

export default { background: 0x0d0c0b, wide: WIDE, tall: TALL, build, art: { paper: ['paper.avif'], type: ['type.avif', 'sharp'], typeTall: ['type_tall.avif', 'sharp'], temple: ['temple.avif'], carved: ['carved.avif', 'sharp'] } };

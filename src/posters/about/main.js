// About: Michelangelo's two hands across the middle of the page. The drawing is made before your eyes: lines first, then the ink. As you scroll the two hands reach
// for each other, touch, and the spark between them opens the page. Behind it the sky turns, and the ink of the hands becomes the scales, the arrow and the ship:
// decide, clear, build. It ends in the sky. If a project follows, the ink of the ship comes down on that poster and prints it.
import { Texture, RepeatWrapping, LinearMipmapLinearFilter, NoColorSpace, DoubleSide, Vector2, Vector3, Vector4 } from 'three';
import { ease, clamp, mix, smooth, ramp, rand, tray } from '../lib/stage.js';
import * as glsl from './shaders.js';
import { WIDE, TALL, NEXT, BEAT, STAR, clock } from './story.js';
import { coins, arms, lettering, pen, stars, dust, figures, lines, sayings, tail, TAIL, PLACE, COINS, SPOT, REST } from './shapes.js';
import box from './boxes.json';
import { DESK } from '../lib/leaf.js';

const NONE = 4, LIST = box.list, ALL = 1e5, PI = Math.PI, TAU = PI * 2, WORKS = ['chatbot', 'sentinel', 'keyboard', 'noesis'], LAMP = { wide: [804.3, 362.1], tall: [520, 97] }, ADAM = [936, 572], LONG = 3.7;   // long: seconds the drawing takes   lamp: the light on the halo of the chatbot poster, where the star goes
const even = (v, [a, z]) => clamp((v - a) / (z - a)), on = (v, [a, z]) => ramp(v, a, z), out3 = (t) => 1 - (1 - clamp(t)) ** 3, hill = (v, [a, z]) => Math.sin(even(v, [a, z]) * PI);

function build(ctx) {
  const { renderer, U, T, raw, sheet, layer, mouse, hit, small } = ctx, n0 = (v = 0) => ({ value: v }), four = (a, b, c, d) => n0(new Vector4(a, b, c, d));
  const wrap = new Texture(raw.grain); wrap.flipY = false; wrap.premultiplyAlpha = false; wrap.colorSpace = NoColorSpace; wrap.minFilter = LinearMipmapLinearFilter; wrap.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); wrap.wrapS = wrap.wrapT = RepeatWrapping; wrap.needsUpdate = true; renderer.initTexture(wrap);

  // ---- the page, and what stands on it
  const S = {
    uInk: n0(new Vector3(1, 1, 1)), uSheet: n0(1), uPen: n0(new Vector2()), uRing: n0(1), uCast: n0(1), uDrawn: four(1, 1, -ALL, 1), uRow: four(0, 0, 0, 0), uRay: n0(new Vector3(1, 0, 0)), uTall: n0(), uWave: n0(new Vector2()), uWord: four(NONE, NONE, 0, 1),
    uHandL: four(...ADAM, 0, 0), uHandR: four(...REST, 0, 0), uBend: n0(new Vector3()), uCoin: { value: COINS.map(([x, y]) => new Vector4(x, y, 0, 0)) }, uLine: n0(3.4), tGrain: { value: wrap },
    tPaper: T.paper, tHalo: T.halo, tWords: T.words, tType: T.type, tHands: T.hands, tRelief: T.relief, tMarks: T.marks,
    // the sky, and what is in it
    uHole: four(0, 0, 0, 1), uTurn: n0(), uSweep: n0(), uQuiet: four(960, 590, 400, 300), tSky: T.sky, tFigs: T.figs, tSay: T.say, uPlace: { value: [0, 1, 2].map(() => new Vector4()) }, uHow: { value: [0, 1, 2].map(() => new Vector4()) },
    uStars: n0(new Vector3()), uStarsA: n0(1), uSay: four(0, 0, 0, 0), uPhase: n0(), uMany: n0(small ? 0.42 : 0.2), uTrail: n0(), uWreath: n0(452), uGlow: n0(0.3), uPush: n0(new Vector3()), uNext: four(0, 0, 1, 1), uAt: n0(new Vector3(...SPOT, 30)), uSpark: four(18, 0, 0, 0),
  };
  const solid = { depthTest: true, depthWrite: true, side: DoubleSide }, open = { side: DoubleSide };
  const page = [
    layer(sheet([[-1500, -800, 3420, 2000], [DESK[0], DESK[1], -1500, DESK[3]], [3420, DESK[1], DESK[2], DESK[3]], [-1500, DESK[1], 3420, -800], [-1500, 2000, 3420, DESK[3]]], 82, 47), glsl.flatVert, glsl.paperFrag, S, 0, { transparent: false, far: tray([40, 1880]) }), layer(sheet([[630, 242, 1290, 902]]), glsl.flatVert, glsl.haloFrag, S, 11, { far: glsl.RING }),
    layer(lettering(box), glsl.typeVert, glsl.typeFrag, S, 12), layer(sheet([[780, 600, 1140, 814]]), glsl.flatVert, glsl.wordFrag, S, 13, { far: glsl.NEAR }), layer(coins(small), glsl.coinVert, glsl.coinFrag, S, 40, { ...solid, far: glsl.RING }),    layer(arms(small), glsl.handVert, glsl.handFrag, S, 41, solid),
  ], plan = layer(pen(), glsl.penVert, glsl.penFrag, S, 14, { ...open, far: glsl.RING });
  const heaven = layer(sheet([[-2700, -2700, 4620, 3840]]), glsl.skyVert, glsl.skyFrag, S, 50, { far: 0 }), fixed = layer(stars(small), glsl.starVert, glsl.starFrag, S, 51, { ...open, far: '0. + uFar * (.45 + 1.3 * star.w)' }), pictures = layer(figures(), glsl.figVert, glsl.figFrag, S, 55, open);
  const ink = layer(dust(raw.dots, raw.land, small), glsl.dustVert, glsl.dustFrag, S, 56, open), joined = layer(lines(false), glsl.lineVert, glsl.lineFrag, S, 57, open), said = layer(sayings(box.sky, false), glsl.sayVert, glsl.sayFrag, S, 58, open);
  const comet = layer(tail(), glsl.tailVert, glsl.tailFrag, S, 60, open), spark = layer(sheet([[-130, -130, 130, 130]]), glsl.sparkVert, glsl.sparkFrag, S, 61, { far: glsl.NEAR });

  // ---- a phone has its own places for everything in the sky
  let laid = false, spots = PLACE.wide; const lay = () => { if (ctx.tall === laid) return; laid = ctx.tall; spots = laid ? PLACE.tall : PLACE.wide; joined.geometry.dispose(); said.geometry.dispose(); joined.geometry = lines(laid); said.geometry = sayings(box.sky, laid); };
  const QUIET = { wide: [[960, 600, 430, 300], [310, 640, 330, 230], [1410, 960, 330, 220], [1660, 480, 300, 230]], tall: [[960, 590, 270, 210], [960, 905, 300, 190], [960, 905, 300, 190], [960, 905, 300, 190]] };

  // ---- how each picture is held: turned, tipped, moved. The scales tip when the star lands in the left pan, and come to rest level: a good answer
  const how = (i, q, t, o) => {
    if (i === 0) { const u = Math.max(0, (q - BEAT.land) / 0.013); return o.set(0, -0.105 * Math.exp(-u * 0.62) * Math.sin(Math.min(u, 12) * 1.9) + 0.010 * Math.sin(t * 0.8) + mouse.x * 0.035, 0, 0); }
    if (i === 1) { const a = laid ? -0.62 : 0, d = a - 0.283, come = (1 - out3(even(q, [BEAT.turn[1][0] + 0.02, BEAT.turn[1][1] + 0.014]))) * -760 + 34 * even(q, [BEAT.turn[1][1], BEAT.turn[2][0]]) + 700 * even(q, [BEAT.turn[2][0], BEAT.turn[2][1]]) ** 2; return o.set(a, 0, Math.cos(d) * come, Math.sin(d) * come + Math.sin(t * 1.1) * 2.5); }
    return o.set(0.012 * Math.sin(t * 0.7) - 0.02 * mouse.x, 0, (laid ? 26 : 70) * (even(q, [BEAT.turn[2][1] - 0.03, BEAT.settle[0]]) - 0.6), 5 * Math.sin(t * 0.9));
  };
  const held = (i, [cx, cy], q, t, o) => { const g = how(i, q, t, H4), [x, y, h] = spots[i]; if (i === 0) cy += g.y * -0.284; const s = Math.sin(g.x), c = Math.cos(g.x); o[0] = x + (cx * c - cy * s) * h + g.z; o[1] = y + (cx * s + cy * c) * h + g.w; return o; }, H4 = new Vector4();
  // where the star is. From one place to the next it goes round the middle, like everything else in the sky
  const where = (k, q, t, o) => {
    if (k === 'words') { o[0] = 960; o[1] = laid ? 372 : 302; } else if (k === 'above') held(0, [-0.284, -0.02], BEAT.land - 1, t, o); else if (k === 'pan') held(0, [-0.284, 0.196], q, t, o); else if (k === 'tip') held(1, [0.716, -0.279], q, t, o); else if (k === 'mast') held(2, [0.0285, -0.425], q, t, o); else if (k === 'next') { const n = S.uNext.value; const [lx, ly] = LAMP[laid ? 'tall' : 'wide']; o[0] = n.x + lx * n.z; o[1] = n.y + ly * n.z; } else { o[0] = SPOT[0]; o[1] = SPOT[1]; } return o;
  }, A2 = [0, 0], B2 = [0, 0];
  const star = (q, t, o) => {
    let i = 0; while (i < STAR.length - 2 && q > STAR[i + 1][0]) i++; const [a, m] = STAR[i], [b, n] = STAR[i + 1], f = clamp((q - a) / (b - a)), u = n === 'pan' && m === 'above' ? f * f : smooth(f); where(m, q, t, A2); if (m === n || f <= 0) { o[0] = A2[0]; o[1] = A2[1]; return o; } where(n, q, t, B2); if (f >= 1 || m === 'above') { o[0] = mix(A2[0], B2[0], u); o[1] = mix(A2[1], B2[1], u); return o; }
    const ax = A2[0] - SPOT[0], ay = A2[1] - SPOT[1], bx = B2[0] - SPOT[0], by = B2[1] - SPOT[1], ra = Math.hypot(ax, ay), rb = Math.hypot(bx, by), tb = rb < 1 ? Math.atan2(ay, ax) + 2.4 : Math.atan2(by, bx), ta = ra < 1 ? tb - 2.4 : Math.atan2(ay, ax), d = (((tb - ta) % TAU) + TAU) % TAU, w = ta + d * u, r = mix(ra, rb, u); o[0] = SPOT[0] + Math.cos(w) * r; o[1] = SPOT[1] + Math.sin(w) * r; return o;
  };

  const pointed = () => { let over = NONE; hit(0, p, glsl.RING); COINS.forEach(([x, y], i) => { if (Math.hypot(p.x - x, p.y - y) < 46) over = i; }); hit(0, p); if (!laid && p.x > box.left && p.x < box.right) LIST.forEach((y, i) => { if (Math.abs(p.y - y) < 19) over = i; }); return over; };
  const p = { x: 0, y: 0 }, over_ = COINS.map(() => ({ a: 0, v: 0 })), P2 = [0, 0], show = (m, v) => { m.visible = v; };
  let born = 0, T1 = 0, tap = -1, pick = NONE, under = 0, shownRow = 0, ray = { a: 0, w: 0 }, close = 0, kick = 0, spin = 0, lastTurn = null, lastPhase = 0, sweep = 0, trail = 0, push = 0;

  return {
    // exactly the printed poster
    calm() { born = null; T1 = 1; tap = -1; pick = NONE; for (const o of over_) o.a = o.v = 0; under = ray.w = close = kick = spin = sweep = trail = push = 0; lastTurn = null; S.uWord.value.set(NONE, NONE, 0, 1); },
    set drawn(v) { T1 = v; }, get drawn() { return T1; },   // for the tests
    // a click on a work opens its page, if that is in the same file. Anywhere else: on the page the two fingers meet and gold runs out over it, in the sky everything goes round for a moment
    click(now) { if (born === null) return; const i = T1 >= 0.9 && S.uHole.value.x === 0 ? pointed() : NONE; if (i < NONE && ctx.go?.(WORKS[i])) return; if (S.uHole.value.y > 1 && S.uHole.value.w > 0.5) kick = 1; else tap = now; },
    frame(now, dt, V) {
      const q = clock(V.p, ctx.tall); if (V.next) S.uNext.value.set(V.next.x, V.next.y, V.next.k, 1 - ramp(q, ...BEAT.dry)); if (born === 0) { born = now; if (q > 0.03) T1 = 1; } const still = born === null, t = still ? 0 : (now - born) / 1000, quiet = q < 0.012 && V.p < 0.02 && T1 >= 0.9; lay(); S.uLine.value = clamp((ctx.H * ctx.dpr) / 1080, 0.8, 2.4) * 3.5;

      // ---- the drawing is made: lines, outlines, ink, letters, and the star last. If you scroll, it hurries up
      if (T1 < 1) T1 = Math.min(1, T1 + (dt / LONG) * (q > 0.004 ? 4 : 1)); const D = T1, live = smooth((D - 0.8) / 0.2) * (still ? 0 : 1);
      S.uSheet.value = smooth((D - 0.2) / 0.34); S.uRing.value = even(D, [0.1, 0.44]); S.uPen.value.set(D < 1 ? D * LONG : even(q, [0.014, 0.082]) * 2.2, D < 1 ? smooth(D / 0.03) * (1 - smooth((D - 0.66) / 0.3)) : ramp(q, 0.012, 0.03) * (1 - ramp(q, 0.12, 0.134))); show(plan, S.uPen.value.y > 0.002);
      S.uInk.value.set(out3((D - 0.36) / 0.34), 1, even(D, [0.56, 0.96]));
      S.uDrawn.value.set(even(D, [0.1, 0.5]), even(D, [0.38, 0.82]), mix(-420, 1500, even(q, [0.102, 0.185])), 1); S.uCast.value = smooth((D - 0.4) / 0.4);

      // ---- the two fingers: how far apart, how close, and what a click does
      hit(0, p, glsl.NEAR); const c = tap < 0 ? -9 : (now - tap) / 1000 - 0.2; if (tap >= 0 && now - tap > 2400) tap = -1; const met = c < 0 ? smooth(1 + c / 0.22) : smooth(1 - (c - 0.05) / 0.4), lit = c < 0 ? 0 : Math.exp(-c / 0.16), gold = c > 0 && c < 1.3 ? c : 0;
      const here = mouse.on && quiet ? Math.exp(-(((p.x - SPOT[0]) / 260) ** 2) - ((p.y - SPOT[1]) / 210) ** 2) : 0; close += (here * 0.62 - close) * (still ? 1 : ease(dt, 4));   // point at the gap and they come closer
      const apart = on(q, BEAT.apart) * (1 - on(q, BEAT.near)), near = Math.max(met, close, on(q, BEAT.near)), blast = even(q, [BEAT.touch + 0.006, 0.21]) ** 1.3, come = 1 - out3(D / 0.86), b1 = Math.sin(t * 0.85) * live, b2 = Math.sin(t * 0.7 + 1.3) * live, float = 1 - near;
      S.uHandL.value.set(ADAM[0] - 150 * come - 40 * apart + 11 * near - 210 * blast + mouse.x * 7 * live * float, ADAM[1] + 34 * come + 12 * apart - 3 * near + 40 * blast - mouse.y * 5 * live * float + b1 * 3.4 * float, 3 * live * (1 + b1) + 34 * apart + 46 * blast, 0.006 * b1 + 0.028 * apart - 0.03 * come + 0.05 * blast);
      S.uHandR.value.set(REST[0] + 150 * come + 48 * apart - 7.7 * near + 210 * blast - mouse.x * 6 * live * float + b2 * 2.2 * float, REST[1] - 26 * come - 10 * apart + 2 * near - 40 * blast - mouse.y * 6 * live * float + b2 * 3.6 * float, 4 * live * (1 + b2) + 46 * apart + 46 * blast, -0.006 * b2 - 0.022 * apart + 0.03 * come + 0.04 * blast);
      S.uBend.value.set(0.10 * apart + 0.03 * b1 - 0.03 * near + 0.08 * come, 0.022 * b2 - 0.05 * apart, 0.6 * b1 + 0.8 * apart - 0.8 * near);

      // ---- the spark, the light, the sky behind it
      const H = S.uHole.value, l = even(q, BEAT.light), d = even(q, BEAT.dark), flash = ramp(q, 0.109, 0.115) * (1 - ramp(q, 0.14, 0.2)); H.set(l > 0 ? 6 + 2950 * l ** 2.3 : 0, d > 0 ? 3000 * d ** 2.3 : 0, flash, 1 - on(q, BEAT.clear)); const sky_ = l > 0 && H.w > 0.001; if (d >= 1) H.x = H.y = 1e4;
      const reach = 0.5 * Math.hypot(V.h * Math.max(ctx.W / ctx.H, 0.1), V.h) * 1.12, covered = q > BEAT.say[1][0] || sky_ && H.y * 0.72 > reach; const deep = -640 * smooth((H.y - 700) / 1900) * H.w; heaven.material.uniforms.uFar.value = deep; fixed.material.uniforms.uFar.value = deep;   // the sky lies far behind the pictures in it
      for (const m of page) show(m, !covered); show(heaven, sky_); show(fixed, sky_ && H.y > 40); if (covered) plan.visible = false;

      // ---- the sky turns, and while it turns everything in it draws its circle
      if (kick > 0.001) { spin += kick * dt * 2.6; kick *= Math.exp(-dt * 2.2); } const [g1, g2, g3] = BEAT.turn, turn = t * 0.007 + spin + 0.7 * on(q, BEAT.leave) + 1.25 * (on(q, g1) + on(q, g2) + on(q, g3)), phase = even(q, BEAT.leave) + even(q, g1) + even(q, g2) + even(q, g3) + even(q, BEAT.settle), move = Math.max(hill(q, g1), hill(q, g2), hill(q, g3));
      const rate = lastTurn === null || dt < 1e-5 ? 0 : Math.abs(turn - lastTurn) / dt, rush = dt < 1e-5 ? 0 : Math.abs(phase - lastPhase) / dt; lastTurn = turn; lastPhase = phase; sweep += (clamp(rate * 0.16, 0, 0.7) - sweep) * ease(dt, 7); trail += (clamp(rush * 0.05, 0, 0.055) - trail) * ease(dt, 7);
      S.uTurn.value = turn; S.uSweep.value = Math.max(sweep, 0.16 * move, 0.05 * hill(q, BEAT.leave)); S.uPhase.value = phase; S.uTrail.value = phase % 1 === 0 ? 0 : Math.max(trail, 0.022); show(ink, phase > 0 && S.uNext.value.w > 0.001); S.uWreath.value = laid ? 330 : 456;
      const pushed = mouse.on && sky_ ? 1 : 0; push += (pushed - push) * ease(dt, 5); if (sky_) hit(0, p); S.uPush.value.set(p.x, p.y, push);

      // ---- the three pictures and the words
      const ends = [g2[0], g3[0], BEAT.settle[0]]; let any = false; for (let i = 0; i < 3; i++) { const z = BEAT.turn[i][1], [x, y, h] = spots[i], a = ramp(q, z - 0.02, z + 0.014) * (1 - ramp(q, ends[i], ends[i] + 0.026)); S.uPlace.value[i].set(x, y, h, a); if (a > 0) any = true; how(i, q, t, S.uHow.value[i]); S.uStars.value.setComponent(i, even(q, [z - 0.008, z + 0.05]) * (1 - ramp(q, ends[i] - 0.004, ends[i] + 0.018))); }
      show(pictures, any); show(joined, S.uStars.value.x + S.uStars.value.y + S.uStars.value.z > 0.001); const W4 = S.uSay.value; let talk = false; BEAT.say.forEach(([a, b, c1, e], i) => { const v = even(q, [a, b]) + even(q, [c1, e]); W4.setComponent(i, v); if (v > 0 && v < 2) talk = true; }); show(said, talk);
      const Q = QUIET[laid ? 'tall' : 'wide'], qi = clamp(phase - 1, 0, 2.999), i0 = Math.floor(qi), f0 = smooth(qi - i0); S.uQuiet.value.set(...Q[i0].map((v, k) => mix(v, Q[i0 + 1][k], f0)));

      // ---- the gold star
      const X = S.uAt.value, inSky = q > STAR[0][0], down = on(q, BEAT.settle), gone = ramp(q, BEAT.settle[1] + 0.004, BEAT.dry[0] + 0.02), big = inSky ? smooth(even(q, [0.116, 0.16])) : 0; star(inSky ? q : 0, t, P2); spark.material.uniforms.uFar.value = glsl.NEAR * (1 - big); X.set(P2[0], P2[1], (30 + 40 * big) * (1 - down)); const lights = smooth((D - 0.84) / 0.06) * (1 - gone), first = D < 1 ? Math.exp(-Math.max(D - 0.86, 0) * 26) * (D > 0.86 ? 0.75 : 0) : 0;
      S.uSpark.value.set(lights * (17.5 + (still ? 0 : 1.6 * Math.sin(t * 2.3) * live)) * (1 + 0.5 * big) * (1 - 0.45 * apart), Math.max(lit, first, q < 0.13 ? flash : 0.8 * ramp(q, BEAT.settle[1] - 0.004, BEAT.settle[1]) * (1 - gone), 0), still ? 0 : 0.05 * Math.sin(t * 1.1) * live + lit * 0.5 + big * t * 0.25, 0); show(spark, lights > 0.01); S.uWave.value.set(gold * 1500, gold ? (1 - gold / 1.3) ** 0.7 : 0);
      if (inSky && big > 0) { const at = comet.geometry.attributes.at, way = comet.geometry.attributes.way; let x0 = X.x, y0 = X.y; for (let i = 0; i < TAIL; i++) { star(Math.max(STAR[0][0], q - i * 0.0009), t, P2); const dx = x0 - P2[0], dy = y0 - P2[1], n = Math.hypot(dx, dy), u = n > 0.02 ? dx / n : 0, v = n > 0.02 ? dy / n : 0; for (let k = 0; k < 2; k++) { at.setXYZ(i * 2 + k, P2[0], P2[1], X.z); way.setXY(i * 2 + k, u, v); } x0 = P2[0]; y0 = P2[1]; } way.setXY(0, way.getX(2), way.getY(2)); way.setXY(1, way.getX(2), way.getY(2)); at.needsUpdate = way.needsUpdate = true; } show(comet, inSky && big > 0 && gone < 1);

      // ---- point at a work, on its coin or in the list, and its coin turns over to gold. The hands stay where they are
      pick = mouse.on && quiet && !still ? pointed() : NONE; ctx.hand?.(pick < NONE);
      COINS.forEach(([x, y], i) => { const o = over_[i], in_ = smooth((D - 0.5 - i * 0.045) / 0.2), goal = pick === i ? PI : 0; if (still) o.a = o.v = 0; else for (let left = Math.min(dt, 0.05); left > 1e-6; left -= 0.008) { const h = Math.min(left, 0.008); o.v += ((goal - o.a) * 85 - o.v * 13) * h; o.a += o.v * h; } const a = o.a + (1 - in_) * PI * 1.5; S.uCoin.value[i].set(x, y, in_ > 0.001 ? 42 * Math.abs(Math.sin(a)) : -1e4, a); });

      // ---- the name under the two fingertips, its row in the list, and where it is on the ring
      const W = S.uWord.value; if (W.z === 0 && pick !== W.x) { W.y = pick; W.z = 1e-4; } if (W.z > 0) { W.z += still ? 1 : dt * 4.6; if (W.z >= 1) { W.x = W.y; W.z = 0; } } W.w = smooth((D - 0.82) / 0.14);
      if (pick < NONE && pick !== shownRow) { under += (0 - under) * ease(dt, 18); if (under < 0.03) shownRow = pick; } else under += ((pick < NONE ? 1 : 0) - under) * ease(dt, pick < NONE ? 7 : 12); if (under < 0.003 && pick === NONE) under = 0;
      S.uRow.value.set(LIST[shownRow] ?? 0, under, 0, 0); ray.w += ((pick < NONE ? 1 : 0) - ray.w) * (still ? 1 : ease(dt, 8)); if (pick < NONE) { const [cx, cy] = COINS[pick], want = Math.atan2(cy - 572, cx - 960); ray.a = ray.w < 0.05 ? want : ray.a + (want - ray.a) * ease(dt, 7); } S.uRay.value.set(Math.cos(ray.a), Math.sin(ray.a), ray.w);
      S.uTall.value = laid ? 1 - ramp(V.p, 0.014, 0.036) * (1 - ramp(V.p, 0.14, 0.165)) : 0;
    },
  };
}

export default {
  art: { paper: ['paper.avif'], type: ['type.avif'], hands: ['hands.avif'], relief: ['relief.png', 'field'], halo: ['halo.avif'], marks: ['marks.avif', 'sharp'], words: ['words.avif'], figs: ['figs.avif'], say: ['say.avif', 'sharp'], sky: ['sky.avif'], dots: ['dust.bin', 'bytes'], land: ['land.bin', 'bytes'], grain: ['grain.png', 'image'] },
  wide: WIDE, tall: TALL, next: NEXT, background: 0x0d0c0b, build, dark: true,   // dark: only its first view is the printed page
};

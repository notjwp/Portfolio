// Accessibility Keyboard: the lights go out, your cursor is the lamp, and the arc of keys becomes a keyboard you can type on.
import { BufferGeometry, BufferAttribute, CanvasTexture, NoColorSpace, Vector2, Vector3, Vector4, AdditiveBlending, FrontSide, DoubleSide } from 'three';
import { ease, clamp, mix, smooth, ramp } from '../lib/stage.js';
import * as glsl from './shaders.js';
import { offers } from './words.js';
import { WIDE, TALL, PHONE, NEXT } from './story.js';
import { DESK } from '../lib/leaf.js';
import bold from '@fontsource/geist-mono/files/geist-mono-latin-700-normal.woff2';
import semi from '@fontsource/geist-mono/files/geist-mono-latin-600-normal.woff2';

const KEYS = 'qwertyuiopasdfghjklzxcvbnm', D = Math.PI / 180, CX = 1383.5, CY = 320, L = KEYS.indexOf('l');
const REST = 'turn on the l', SCRIPT = 'turn on the light';
const ROW = (i) => (i < 10 ? 0 : i < 19 ? 1 : 2), COL = (i) => (i < 10 ? i - 4.5 : i < 19 ? i - 14 : i - 22);
const ARC = KEYS.split('').map((_, i) => { const r = ROW(i); return { r: [237, 202, 167][r], a: COL(i) * [11.6, 12.889, 16.57][r] * D, w: [5.285, 5.835, 7.53][r] * D }; });
const FINGERS = [[[1114.7, 394.1], [1138.9, 373], [1160.8, 350.4], [1185, 333.2]], [[1124.1, 323.8], [1128.8, 288.7], [1134.3, 266], [1138.2, 246.5]], [[1093.6, 319.1], [1092.8, 280.1], [1093.6, 254.3], [1093.6, 231.6]], [[1066.3, 326.2], [1059.3, 291], [1051.4, 268.3], [1049.1, 247.3]], [[1043.6, 339.4], [1032.7, 316], [1022.5, 300.4], [1013.9, 287.9]]];
const VOICE = [3, 6, 11, 17, 9, 22, 15, 25, 13, 19, 8, 12, 5, 2.5];

function build(ctx) {
  const { U, T, sheet, layer, mouse, hit, camera } = ctx, board = new Vector3(424, -20, 215), BX = 1384, BY = 620;
  const S = {
    uDark: { value: 0 }, uFire: { value: 1 }, uCast: { value: 0 }, uLamp: { value: new Vector4(0, 0, 90, 0) }, uDawn: { value: new Vector4(424, 60, 0, 0) }, uHot: { value: new Vector4() }, uBoard: { value: board }, uBurn: { value: 0 },
    uFinger: { value: Array.from({ length: 6 }, () => new Vector2()) }, uGear: { value: new Vector2() }, uBlink: { value: 1 }, uGaze: { value: new Vector4(1419, 307, 1555, 219) }, uBeam: { value: new Vector4() }, uFlow: { value: 0 }, uVoice: { value: new Array(14).fill(1) },
    uHold: { value: new Array(26).fill(0) }, uPress: { value: new Array(26).fill(0) }, uRows: { value: new Vector3(0, 1, 0) }, uBuild: { value: 0 }, uLive: { value: 0 }, uCaret: { value: 209 }, uBlinkOn: { value: 1 }, uScreen: { value: 0 }, uPick: { value: 0 }, uPill: { value: new Vector2(620, 690) }, uStack: { value: 0 }, uGlare: { value: 260 },
    tPaper: T.paper, tType: T.type, tSmith: T.smith, tRelief: T.relief, tForge: T.forge, tHand: T.hand, tArc: T.arc, tTicks: T.ticks, tRest: T.typed, tCaps: T.keycaps,
  };
  // ---- the live line of text: red is ink, green marks pale words on a filled button
  const paperline = Object.assign(document.createElement('canvas'), { width: 2370, height: 108 }), pen = paperline.getContext('2d'), live = new CanvasTexture(paperline); live.flipY = false; live.colorSpace = NoColorSpace; live.anisotropy = 8; S.tLive = { value: live };
  let text = '', shown = null, list = [], pills = [];
  const write = (t) => {
    if (t === shown) return; shown = t; text = t; list = offers(t); const x = pen; x.setTransform(3, 0, 0, 3, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, 790, 36);
    const cut = t.length > 50 ? '…' + t.slice(-49) : t; x.font = '700 16.5px "Geist Mono"'; x.fillStyle = '#f00'; x.fillText(cut, 16, 23); S.uCaret.value = 78 + cut.length * 9.9 + 2.3;
    x.font = '600 14.5px "Geist Mono"'; let r = 774; pills = []; for (let i = list.length - 1; i >= 0; i--) { const w = Math.round(list[i].length * 8.7 + 22.4), l = r - w; pills[i] = [62 + l, 62 + r]; x.strokeStyle = x.fillStyle = '#f00'; x.lineWidth = 1.6; x.strokeRect(l + 0.8, 5.8, w - 1.6, 23.4); if (i === 0) { x.fillRect(l, 5, w, 25); x.fillStyle = '#ff0'; } x.fillText(list[i], l + 11.05, 22); r = l - 8; }
    if (pills[0]) S.uPill.value.set(pills[0][0] - 1, pills[0][1] + 1); live.needsUpdate = true;
  };
  write(REST);

  // ---- layers
  layer(sheet([[...DESK, 0]]), glsl.flatVert, glsl.paperFrag, S, 0, { transparent: false });
  layer(sheet([[60, 290, 384, 695, 8]]), glsl.flatVert, glsl.forgeFrag, S, 1);
  layer(sheet([[0, 0, 1920, 1200, 0]]), glsl.flatVert, glsl.typeFrag, S, 2);
  layer(sheet([[62, 1034, 852, 1160, 0]]), glsl.flatVert, glsl.rowsFrag, S, 3);
  layer(sheet([[62, 993, 852, 1029, 0]]), glsl.flatVert, glsl.lineFrag, S, 3);
  layer(sheet([[1150, 40, 1620, 190, 6]]), glsl.flatVert, glsl.ticksFrag, S, 3);
  const body = sheet([[978, 166, 1778, 1166]], 100, 125), P = body.getAttribute('position'), bone = new Float32Array(P.count * 4), bent = new Float32Array(P.count * 2).fill(0);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i); let best = 1e9, pickF = 5, along = 0; bent[i * 2] = 5; if (x > 1210 || y > 420) continue;
    FINGERS.forEach((f, k) => { let s0 = 0; for (let j = 0; j < 3; j++) { const [ax, ay] = f[j], [bx, by] = f[j + 1], l = Math.hypot(bx - ax, by - ay), t = Math.max(j ? 0 : -0.6, Math.min(j === 2 ? 2 : 1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (l * l))), d = Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)); if (d < best) { best = d; pickF = k; along = s0 + t * l; } s0 += l; } });
    const f = FINGERS[pickF], dx = f[3][0] - f[0][0], dy = f[3][1] - f[0][1], l = Math.hypot(dx, dy); bone.set([f[0][0], f[0][1], dx / l, dy / l], i * 4); bent.set([pickF, best < 34 ? smooth((along - 2) / (l * 0.8)) : 0], i * 2);
  }
  body.setAttribute('aBone', new BufferAttribute(bone, 4)); body.setAttribute('aBend', new BufferAttribute(bent, 2));
  layer(body, glsl.smithVert, glsl.smithFrag, S, 4);
  layer(sheet([[1340, 296, 1382, 326, 20], [1386, 296, 1430, 326, 20]]), glsl.flatVert, glsl.eyeFrag, S, 5);
  layer(sheet([[0, -14, 1, 14]], 32, 1), glsl.gazeVert, glsl.gazeFrag, S, 7.5, { side: DoubleSide, depthTest: true });
  layer(sheet(VOICE.map((h, i) => [1488.4 + i * 8, -1, 1495.6 + i * 8, 1, 1492 + i * 8, h, i])), glsl.voiceVert, glsl.voiceFrag, S, 5);

  // keys, far row first so nearer ones cover them
  { const pos = [], key = [], side = [], arcs = [], seat = [], idx = [], n = 8; KEYS.split('').forEach((_, i) => {
    const A = ARC[i], r = ROW(i), put = (x, y, z, s) => { pos.push(x, y, z); key.push(i); side.push(...s); arcs.push(A.r, A.a, 16, A.w + 1 / A.r); seat.push(COL(i) * 58, [58, 0, -58][r]); return pos.length / 3 - 1; };
    const wall = (p, q, s) => { const a = put(...p, 1, s), b = put(...q, 1, s), c = put(...q, 0, s), d = put(...p, 0, s); idx.push(a, d, c, a, c, b); };
    for (let k = 0; k < n; k++) { const a = -1 + (2 * k) / n, b = a + 2 / n; wall([b, 1], [a, 1], [0, 1, 0]); wall([a, -1], [b, -1], [0, -1, 0]); } wall([-1, 1], [-1, -1], [-1, 0, 0]); wall([1, -1], [1, 1], [1, 0, 0]);
    for (let k = 0; k < n; k++) { const a = -1 + (2 * k) / n, b = a + 2 / n, s = [0, 0, 1], v = [put(a, -1, 1, s), put(b, -1, 1, s), put(b, 1, 1, s), put(a, 1, 1, s)]; idx.push(v[0], v[1], v[2], v[0], v[2], v[3]); }
  }); const g = new BufferGeometry(), at = (name, a, s) => g.setAttribute(name, new BufferAttribute(new Float32Array(a), s)); at('position', pos, 3); at('aKey', key, 1); at('aSide', side, 3); at('aArc', arcs, 4); at('aSeat', seat, 2); g.setIndex(idx); layer(g, glsl.keyVert, glsl.keyFrag, S, 7, { side: FrontSide, depthTest: true, depthWrite: true }); }
  const square = () => sheet([[-1, -1, 1, 1]]), screen = layer(square(), glsl.screenVert, glsl.screenFrag, S, 8, { side: DoubleSide }), bulb = layer(square(), glsl.bulbVert, glsl.bulbFrag, S, 9, { blending: AdditiveBlending, side: DoubleSide });

  // ---- what is held, what is typed
  const hold = S.uHold.value, press = S.uPress.value, vel = new Float32Array(26), tap = new Float32Array(5), fingers = S.uFinger.value, away = new Float32Array(5); hold[L] = 1;
  const N = KEYS.indexOf('n');
  let left = false, born = 0, mine = null, until = 0, flash = -1, flashEnd = 0, over = -1, dwell = 0, nextFinger = 1, last = '', shout = 0, idleAt = 0, resting = true; const p = {}, w = new Vector3(), dir = new Vector3(), lamp = new Vector3(424, 200, 90), beam = new Vector4(500, 0, 240, 0);
  const strike = (i) => { vel[i] += 16; tap[nextFinger] = 1; nextFinger = 1 + (nextFinger % 4); shout = 1; };
  const say = (t, now) => { mine = t.slice(-120); until = now + 7000; };
  const type_ = (ch, now) => { const i = KEYS.indexOf(ch); if (i >= 0) { strike(i); flash = i; flashEnd = now + 260; } say((mine ?? '') + ch, now); };
  const take = (i, now) => { const t = mine ?? text; if (list[i]) say(t.replace(/[a-z]*$/, list[i] + ' '), now); };
  const world = (z) => { w.set(mouse.tx, mouse.ty, 0.5).unproject(camera); dir.copy(w).sub(camera.position); const t = (z - camera.position.z) / dir.z; return w.copy(camera.position).addScaledVector(dir, t); };
  const key = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const now = performance.now(), k = e.key.toLowerCase();
    if (k.length === 1 && k >= 'a' && k <= 'z') type_(k, now);
    else if (mine !== null && (k === ' ' || k === 'backspace' || k === 'tab' || k === 'enter' || k === 'escape')) { e.preventDefault(); if (k === ' ') say(mine + ' ', now); else if (k === 'backspace') say(mine.slice(0, -1), now); else if (k === 'escape') until = 0; else take(0, now); }
  };
  const under = (V) => {
    if (!mouse.on) return -1;
    if (V.build > 0.9) { world(board.z + 25); const x = w.x - board.x, y = w.y - board.y; for (let i = 0; i < 26; i++) if (Math.abs(x - COL(i) * 58) < 27 && Math.abs(y - [58, 0, -58][ROW(i)]) < 27) return i; return -1; }
    if (V.build > 0.02) return -1; hit(4, p); const r = Math.hypot(p.x - CX, p.y - CY), a = Math.atan2(p.x - CX, CY - p.y); for (let i = 0; i < 26; i++) if (Math.abs(r - ARC[i].r) < 17 && Math.abs(a - ARC[i].a) < ARC[i].w + 0.004) return i;
    if (p.x > 62 && p.x < 852 && p.y > 1035 && p.y < 1159) for (let i = 0; i < 26; i++) if (Math.abs(p.x - [418.5, 451.5, 451.5][ROW(i)] - COL(i) * 75 + [0, 0, 0][ROW(i)]) < 36 && Math.abs(p.y - [1055, 1095, 1139][ROW(i)]) < 18) return i;
    return -1;
  };
  let view = {};
  return {
    key,
    calm() { born = null; mine = null; hold.fill(0); hold[L] = 1; press.fill(0); vel.fill(0); tap.fill(0); away.fill(0); write(REST); resting = true; S.uLive.value = 0; },
    click(now) { const i = under(view); if (i >= 0) { type_(KEYS[i], now); dwell = -1e9; return; } hit(0, p); if (view.build < 0.02 && p.y > 995 && p.y < 1026) pills.forEach(([a, b], j) => { if (p.x > a && p.x < b) take(j, now); }); },
    frame(now, dt, V, at) {
      view = V; if (born === 0) { born = now; idleAt = now + 3500; }
      const t = born === null ? 0 : (now - born) / 1000, wake = smooth(t / 2.5), k = ease(dt, 15), quiet = V.dark < 0.02 && V.build < 0.02, story = !quiet || (V.type > 0.01 && V.type < 4.3);
      const o = U.uHome.value, f = board.z / o.z; board.x = BX + (o.x - BX) * f - 960; board.y = 600 - BY - (o.y - BY) * f;
      // ---- light
      S.uDark.value = V.dark < 0.98 && V.dawn < 0.01 ? clamp(V.dark * (0.94 + 0.12 * Math.sin(now * 0.05) * Math.sin(now * 0.013) * (V.dark > 0.1 ? 1 : 0))) : V.dark; S.uDawn.value.z = V.dark > 0.001 ? (0.35 * V.dawn + 0.65 * V.dawn * V.dawn) * 2300 : 0; S.uBuild.value = V.build; S.uCast.value = ramp(V.build, 0.5, 1) * Math.max(1 - V.dark, smooth(V.dawn * 1.6));
      const surf = mix(0, board.z + 26, ramp(V.build, 0.5, 1)); if (mouse.on && now - mouse.at < 6000) world(surf); else w.set(400 + 330 * Math.sin(now / 1700), (V.build > 0.5 ? 0 : 190) + (V.build > 0.5 ? 70 : 200) * Math.sin(now / 1130), 0);
      const lm = ease(dt, 9); lamp.x += (w.x - lamp.x) * lm; lamp.y += (w.y - lamp.y) * lm; lamp.z += (surf + mix(92, 66, ramp(V.build, 0.5, 1)) - lamp.z) * lm; S.uLamp.value.set(lamp.x, lamp.y, lamp.z, V.dark * (0.95 + 0.05 * Math.sin(now * 0.011) * Math.sin(now * 0.017))); bulb.visible = V.dark > 0.01 && V.dawn < 0.45; S.uGlare.value = V.h * 0.42 * (1 - smooth(V.dawn * 2.2));
      S.uFire.value = 0.92 + 0.16 * Math.sin(t * 7.1) * Math.sin(t * 4.3); S.uBurn.value = t; S.uGear.value.set(t * 0.22, -t * 0.22 * 18 / 15);

      // ---- the key under the cursor, the scroll, or the demo that runs when nobody is there
      const was = over; over = under(V); if (over !== was) dwell = now; if (over >= 0 && quiet && now - dwell > 420 && dwell > 0) { type_(KEYS[over], now); dwell = -1e9; }
      if (mine !== null && ((now > until && over < 0) || V.pick > 0.4)) { mine = null; idleAt = now + 3000; }
      let line = REST, key = L, on = -1;
      if (born !== null) {
        if (story) { const n = clamp(Math.floor(V.type + 0.35), 0, 4), f = V.type + 0.35 - n; line = SCRIPT.slice(0, 13 + n); key = V.type > 4.38 && V.dawn > 0 ? L : KEYS.indexOf('light'[n]); if (n >= 0 && f < 0.5 && V.build > 0.9 && V.type > 0.02) on = key; if (V.pick > 0.5) line = SCRIPT; idleAt = now + 3000; }
        else if (mine === null && now > idleAt) { const s = (now - idleAt) / 1000, n = Math.floor(s / 0.52); if (n < 5) { line = SCRIPT.slice(0, 13 + Math.min(4, n)); key = KEYS.indexOf('light'[Math.min(4, n)]); } else if (s < 4.6) { line = SCRIPT; key = KEYS.indexOf('t'); } else if (s < 5.4) { line = SCRIPT.slice(0, 17 - Math.floor((s - 4.6) / 0.17)); } else idleAt = now + 4200; }
      }
      if (mine !== null) line = mine; if (line !== last) { if (line.length > last.length && mine === null && last) { const i = KEYS.indexOf(line.at(-1)); if (i >= 0) strike(i); } last = line; }
      if (V.door > 0.25) { over = -1; key = N; idleAt = now + 3000; } resting = mine === null && line === REST; write(line); S.uLive.value = resting ? 0 : 1; if (over >= 0) key = over; else if (now < flashEnd && !(V.door > 0.25)) key = flash;
      S.uBlinkOn.value = born === null || now - until + 7000 < 500 ? 1 : Math.sin(t * 5.6 + 1.3) > -0.35 ? 1 : 0;
      let hx = 0, hy = 0, hz = 0, sum = 1e-4; const rows = [0, 0, 0], B = ramp(V.build, 0.55, 1);
      for (let i = 0; i < 26; i++) {
        hold[i] += ((i === key ? 1 : 0) - hold[i]) * k; if (hold[i] > 0.998) hold[i] = 1; if (hold[i] < 0.002) hold[i] = 0; const want = i === on || i === over ? 0.8 : 0; vel[i] += ((want - press[i]) * 620 - vel[i] * 30) * Math.min(dt, 0.02); press[i] = clamp(press[i] + vel[i] * Math.min(dt, 0.02), -0.25, 1.1); rows[ROW(i)] += hold[i];
        const h = hold[i], A = ARC[i]; hx += h * mix(CX + A.r * Math.sin(A.a) - 960, board.x + COL(i) * 58, B); hy += h * mix(600 - CY + A.r * Math.cos(A.a), board.y + [58, 0, -58][ROW(i)], B); hz += h; sum += h;
      }
      S.uRows.value.set(...rows.map((v) => clamp(v))); S.uHot.value.set(hx / sum, hy / sum, mix(14, board.z + 6, B), V.dark * clamp(sum) * 0.9);
      // ---- the beam goes to whichever key is held
      const A = ARC[key], G = S.uGaze.value, g = key === L ? [1555, 219] : [CX + (A.r - 14) * Math.sin(A.a), CY - (A.r - 14) * Math.cos(A.a)], gk = ease(dt, 13); G.z += (g[0] - G.z) * gk; G.w += (g[1] - G.w) * gk; if (Math.abs(G.z - 1383.5) > 26) left = G.z < 1383.5; const E = left ? [1348, 307] : [1419, 307]; G.x += (E[0] - G.x) * gk; G.y = E[1]; if (key === L && Math.hypot(G.z - 1555, G.w - 219) < 0.05) { G.z = 1555; G.w = 219; }
      S.uBeam.value.set(board.x + COL(key) * 58, board.y + [58, 0, -58][ROW(key)] + 20, board.z + 32, 0).lerp(beam, Math.exp(-dt * 13)); beam.copy(S.uBeam.value); S.uBeam.value.w = ramp(V.build, 0.7, 1);
      S.uFlow.value = t * 9; const b = (t + 1.5) % 5.3; S.uBlink.value = t > 1 && b < 0.16 ? Math.max(0.08, Math.abs(b - 0.08) / 0.08) : 1;
      // ---- voice and hand
      if (mouse.on && quiet) { hit(4, p); if (p.x > 1480 && p.x < 1610 && Math.abs(p.y - 363) < 40) shout = Math.max(shout, 0.9); } shout *= 1 - ease(dt, 2.2);
      const voice = S.uVoice.value; for (let i = 0; i < 14; i++) { const n = Math.sin(t * 6.3 + i * 1.9) * Math.sin(t * 2.7 + i * 0.7) - Math.sin(i * 1.9) * Math.sin(i * 0.7); voice[i] = born === null ? 1 : Math.max(0.2, 1 + n * (0.34 + 0.5 * shout) * wake + shout * 0.35); }
      for (let i = 0; i < 5; i++) { tap[i] *= 1 - ease(dt, 7); let push = 0; if (mouse.on && quiet) { const [x, y] = FINGERS[i][2], d = Math.hypot(p.x - x, p.y - y); push = Math.exp(-(d * d) / 900) * (p.x > x ? -1 : 1); } away[i] += (push - away[i]) * ease(dt, 9); fingers[i].set(born === null ? 0 : 0.05 * wake * (Math.sin(t * 1.15 + i * 0.75) - Math.sin(i * 0.75)) + away[i] * 0.30, tap[i] * 0.2 + Math.abs(away[i]) * 0.14); }
      S.uScreen.value = ramp(V.build, 0.85, 1) * V.dark * (1 - smooth(V.dawn * 3)); screen.visible = S.uScreen.value > 0.01; S.uPick.value = V.pick; S.uStack.value = ctx.tall ? 1 : 0;
    },
  };
}

const fonts = () => Promise.all([['700', bold], ['600', semi]].map(async ([weight, url]) => { const f = new FontFace('Geist Mono', `url(${url})`, { weight }); await f.load(); document.fonts.add(f); })).catch(() => {});
export default { ready: fonts, art: { paper: ['paper.avif'], type: ['type.avif'], smith: ['smith.avif'], relief: ['relief.avif', 'field'], forge: ['forge.avif'], hand: ['hand.avif'], arc: ['arc.avif', 'sharp'], ticks: ['ticks.avif'], typed: ['typed.avif', 'sharp'], keycaps: ['keycaps.avif', 'sharp'] }, wide: WIDE, tall: TALL, phone: PHONE, next: NEXT, background: 0x0a0907, build };

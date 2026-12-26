// Contact: a broken head of marble that says what you write. The lines behind it are Morse code. Every letter goes through the stone as a jolt and leaves along one of the lines; sending
// your message sets all of them off. On the scroll the head opens along four clean cuts, gold inside, and each gap holds one way to reach Jeevan.
import { Texture, RepeatWrapping, LinearMipmapLinearFilter, NoColorSpace, DoubleSide, DynamicDrawUsage, BufferGeometry, BufferAttribute, Vector2, Vector3, Vector4 } from 'three';
import { ease, clamp, mix, smooth, ramp, rand, RAD } from '../lib/stage.js';
import * as glsl from './shaders.js';
import { WIDE, TALL, PHONE, CUT, AXIS, MOUTH, PLACE, LINES, SLANT, KEY, SIGN, LEAVE, OPEN, TURN, strokes, morse } from './story.js';
import { desk, hold, sign, still as lay } from './desk.js';
import { DESK } from '../lib/leaf.js';

const attrs = (g, o) => { for (const [k, [n, v]] of Object.entries(o)) g.setAttribute(k, new BufferAttribute(new Float32Array(v), n)); return g; };
// many small quads in one, -1..1 each way, with numbers that go with each
const quads = (n, more) => {
  const pos = [], idx = [], out = Object.entries(more).map(([k, [size]]) => [k, [size, []]]);
  for (let i = 0; i < n; i++) { const b = i * 4; pos.push(-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0); idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); for (const [k, [, v]] of out) { const a = [more[k][1](i)].flat(); for (let j = 0; j < 4; j++) v.push(...a); } }
  const g = attrs(new BufferGeometry(), { position: [3, pos], ...Object.fromEntries(out) }); g.setIndex(idx); return g;
};
// how deep the stone is, as it was measured: front, back, and where it ends to the left and right
const NX = 153, NY = 129, X0 = -96, X1 = 1120;
const measured = (buf) => {
  const front = new Uint8Array(buf, 0, NX * NY), back = new Uint8Array(buf, NX * NY, NX * NY), rows = new Int16Array(buf.slice(NX * NY * 2)), look = (m, x, y) => { const u = clamp((x - X0) / (X1 - X0)) * (NX - 1), v = clamp(y / 1023) * (NY - 1), i = Math.min(NX - 2, Math.floor(u)), j = Math.min(NY - 2, Math.floor(v)), a = j * NX + i; return 2 * mix(mix(m[a], m[a + 1], u - i), mix(m[a + NX], m[a + NX + 1], u - i), v - j); };
  return { front: (x, y) => look(front, x, y), back: (x, y) => -look(back, x, y), ends: (y) => [rows[y], rows[1024 + y]] };
};
// one side of the stone, in five pieces
const skin = (z, nx, step) => {
  const pos = [], slab = [], idx = [];
  for (let s = 0; s < 5; s++) { const ny = Math.ceil((CUT[s + 1] - CUT[s]) / step), b = slab.length; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = mix(X0, X1, i / nx), y = mix(CUT[s], CUT[s + 1], j / ny); pos.push(x, y, z(x, y)); slab.push(s); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = b + j * (nx + 1) + i, c = a + nx + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); } }
  const g = attrs(new BufferGeometry(), { position: [3, pos], slab: [1, slab] }); g.setIndex(idx); return g;
};
// the four cuts: the top of the piece below and the bottom of the piece above
const cuts = (M, nx) => {
  const pos = [], slab = [], inner = [], idx = [];
  for (let c = 1; c < 5; c++) for (const s of [c - 1, c]) {
    const y = CUT[c], [l, r] = M.ends(y), xs = [l, ...Array.from({ length: nx + 1 }, (_, i) => mix(X0, X1, i / nx)).filter((x) => x > l + 1 && x < r - 1), r], b = slab.length;
    for (const x of xs) { const f = M.front(x, y), k = M.back(x, y); for (const [z, v] of [[f, 0], [k, 1]]) { pos.push(x, y, z); slab.push(s); inner.push(v, f - k, c - 1); } }
    for (let i = 0; i < xs.length - 1; i++) { const a = b + i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  }
  const g = attrs(new BufferGeometry(), { position: [3, pos], slab: [1, slab], inner: [3, inner] }); g.setIndex(idx); return g;
};

const SHOTS = 10, BITS = 6, SEND = 3.4, HELLO = [...'HELLO'], NAMES = ['EMAIL', 'GITHUB', 'LINKEDIN', 'RESUME'];
const settle = (t) => (t >= 1 ? 1 : 1 - 2 ** (-9 * t) * Math.cos(t * 7.5));   // comes in fast, goes a little too far, and stays

function build(ctx) {
  const { renderer, T, raw, sheet, layer, mouse, small } = ctx, n0 = (v = 0) => ({ value: v }), many = (n, f) => ({ value: Array.from({ length: n }, f) });
  const wrap = new Texture(raw.grain); wrap.flipY = false; wrap.premultiplyAlpha = false; wrap.colorSpace = NoColorSpace; wrap.minFilter = LinearMipmapLinearFilter; wrap.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); wrap.wrapS = wrap.wrapT = RepeatWrapping; wrap.needsUpdate = true; renderer.initTexture(wrap);
  const [word, long] = strokes('HELLO'), period = long + 110, cs = Math.cos(SLANT * RAD), sn = Math.sin(SLANT * RAD);
  const S = {
    tGrain: n0(wrap), tPaper: T.paper, tHead: T.head, uShow: n0(1), uOver: n0(), uAway: n0(), uSlant: n0(new Vector3(cs, sn, 50)), uKey: n0(new Vector4(0, 0, 0, 0)), uIn: n0(new Vector4()), uOff: many(2, () => new Vector4()), uMid: n0(new Vector3()), uFlow: n0(), uSpan: n0(1),
    uShot: many(SHOTS, () => new Vector4()), uThread: many(4, () => new Vector4()), uDeep: n0(), uThin: n0(3), uHead: n0(new Vector3()), uSlab: many(5, () => new Vector3()), uAxis: n0(new Vector2(...AXIS)), uJolt: many(7, () => new Vector4(0, 1, 0, 0)), uPlate: n0(12), uOpen: n0(), uCut: { value: CUT }, uGap: { value: [0, 0, 0, 0] },
  };
  const two = { side: DoubleSide }, solid = { side: DoubleSide, depthTest: true, depthWrite: true }, M = measured(raw.depth), ROWS = 27, nx = small ? 38 : 76, step = small ? 24 : 12;
  layer(sheet([DESK]), glsl.paperVert, glsl.paperFrag, { ...S, tType: T.type }, 0, { transparent: false });
  const words = layer(sheet([[0, 0, 1, 1]]), glsl.typeVert, glsl.typeFrag, { ...S, tType: T.type, uBox: n0(new Vector4(0, 0, 1920, 1200)) }, 1), wordsTall = layer(sheet([[0, 0, 1, 1]]), glsl.typeVert, glsl.typeFrag, { ...S, tType: T.typeTall, uBox: n0(new Vector4(660, 0, 1260, 400)) }, 1);
  layer(quads(ROWS * word.length * 2, { stroke: [4, (i) => { const row = Math.floor(i / (word.length * 2)) - (ROWS - 1) / 2, j = i % (word.length * 2), [s, l] = word[j % word.length]; return [row, s + (j < word.length ? 0 : period) + ((row * 397.3) % period), l, i]; }] }), glsl.lineVert, glsl.strokeFrag, S, 2, two);
  const shots = quads(SHOTS * BITS, { slot: [1, (i) => Math.floor(i / BITS)], cap: [2, () => [0, -1]] }), cap = shots.getAttribute('cap'); cap.setUsage(DynamicDrawUsage); layer(shots, glsl.shotVert, glsl.strokeFrag, S, 3, two);
  const back = layer(skin(M.back, nx >> 1, step * 2), glsl.stoneVert, glsl.backFrag, S, 4, solid), inside = layer(cuts(M, 76), glsl.cutVert, glsl.cutFrag, S, 5, solid); layer(skin(M.front, nx, step), glsl.stoneVert, glsl.stoneFrag, S, 6, solid);
  const bits = NAMES.flatMap((n, g) => { const [list, all] = strokes(n); return list.map(([s, l]) => [g, s / all, l / all]); }), threads = layer(quads(bits.length, { bit: [3, (i) => bits[i]] }), glsl.threadVert, glsl.strokeFrag, S, 7, { ...two, depthTest: true });

  let born = 0, show = 0, still = false, flow = 0, before = 0, sentAt = -1e9, typed = -1e9, letter = -1, nextAt = 0, key = 0, twitch = 0, twitchAt = 3, plate = 12, look = 0, kick = 0;
  // the voice: pulses waiting to go through the stone, [from, to, how strong]   jolts: 0-2 the breaks it always has, 3 the voice, 4 all of it, 5 the pointer, 6 a click
  let pulses = [], voice = 0; const J = S.uJolt.value, shot = Array.from({ length: SHOTS }, () => ({ on: false })), poke = { y: 0, a: 0 }, tap = { y: 0, a: 0 }, spot = {}, opened = [0, 0, 0, 0], near = [0, 0, 0, 0]; let turn = 0, px = 0, py = 0;
  // a letter leaves: along a row that has room, to the upper right or to the lower left
  const fire = (code, fast = 1) => {
    let i = shot.findIndex((s) => !s.on); if (i < 0) i = shot.reduce((a, s, j) => (s.age > shot[a].age ? j : a), 0); const o = shot[i], left = Math.random() < 0.34; Object.assign(o, { on: true, age: 0, row: left ? Math.round(rand(-5, 3)) : Math.round(rand(-1, 9)), s: left ? -40 : 0, v: (left ? -1 : 1) * rand(1500, 1950) * fast });
    let x = 0; for (let b = 0; b < BITS; b++) { const m = code[b], l = m === '-' ? 76 : 0; for (let j = 0; j < 4; j++) cap.setXY((i * BITS + b) * 4 + j, x, m ? l : -1); x += l + 19.5; } cap.needsUpdate = true;
  };
  const speak = (c, now, strength = 1) => { const code = morse(c); if (!code) return; let t = Math.max(now, Math.min(now + 160, pulses.at(-1)?.[1] ?? 0) + 30); if (pulses.length > 8) pulses.splice(0, pulses.length - 4); for (const m of code) { const d = m === '-' ? 120 : 46; pulses.push([t, t + d, (m === '-' ? 1 : 0.62) * strength, Math.random() * 90]); t += d + 38; } fire(code); };
  desk.onLetter = (c) => { typed = performance.now(); speak(c, typed); };
  desk.onSend = (text = '') => { sentAt = performance.now(); pulses = []; desk.out = [...text].map(morse).filter(Boolean).slice(0, 26); };
  const breaks = (k) => { J[0].set(278, 33, 46 * k, 11 + twitch); J[1].set(803, 40, 44 * k, 4 + twitch * 1.7); J[2].set(MOUTH, 13, 20 * k, 7 + twitch * 2.3); };

  return {
    // exactly the printed poster
    calm() { still = true; born = null; show = 1; letter = 0; key = 1; twitch = 0; pulses = []; sentAt = typed = -1e9; voice = kick = poke.a = tap.a = 0; plate = 12; flow = 0; for (const s of shot) s.on = false; },
    set shown(v) { show = v; born = v >= 1 ? -1e9 : born; }, get shown() { return show; }, get voice() { return voice; }, opened, shot, jolts: J,   // for the tests
    click() { if (born === null || S.uAway.value > 0.3) return; ctx.hit(120, spot); const h = S.uHead.value; tap.y = (spot.y - h.y) / h.z; if (tap.y > -40 && tap.y < 1060) tap.a = 1; },
    frame(now, dt, V) {
      const q = V.p, tall = ctx.tall, at = tall ? PLACE.tall : PLACE.wide, L = tall ? LINES.tall : LINES.wide; if (born === 0) { born = now; if (q > 0.03) show = 1; }
      const come = born === null ? 1 : V.come, t = come < 1 ? come * 2 : come === 1 || show >= 1 && born < 0 ? 99 : (now - born) / 1000, time = now / 1000, sent = (now - sentAt) / 1000, sending = sent < SEND; words.visible = !tall; wordsTall.visible = tall; S.uAway.value = V.away;

      // ---- the page: printed along the lines, as soon as the first pieces of the head are there
      // after another poster the scroll does all of this, forwards and backwards, and the page is laid over that one
      S.uOver.value = come < 1 ? 1 : 0; if (come < 1) show = ramp(t, 0.36, 1.72) ** 0.9; else if (come === 1) show = 1; else if (show < 1) show = Math.max(show, q > 0.02 ? show + dt * 1.6 : ramp(t, 0.42, 1.75) ** 0.9); S.uShow.value = show;

      // ---- the lines. They drift; the scroll and a message on its way drive them on
      const push = sending ? 2600 * Math.sin(Math.PI * clamp(sent / 1.5)) ** 2 : 0, rush = show < 1 ? 900 * (1 - show) : 0; if (!still) flow += dt * (24 + push + rush) * L.k + clamp(q - before, -0.02, 0.02) * 5200 * L.k; before = q;
      S.uMid.value.set(...L.mid, L.k); S.uSlant.value.z = L.gap; S.uIn.value.set(...L.in); L.off.forEach((r, i) => S.uOff.value[i].set(...r)); S.uSpan.value = period * 2 * L.k; S.uFlow.value = flow % (period * 2 * L.k * 400);

      // ---- what it says: the letters you write; left alone, HELLO from time to time
      if (!still) {
        if (now - typed > 5000 && !sending && q < 0.03 && t > 2.6 && time > nextAt) { letter = (letter + 1) % 5; speak(HELLO[letter], now, 0.55); nextAt = time + (letter === 4 ? 6.5 : 0.24 + 0.13 * morse(HELLO[letter]).length); key = 1; }
        else if (now - typed < 400) key = 0; if (time > nextAt - (letter === 4 ? 5.6 : 0)) key *= Math.exp(-dt * 6);
        if (sending && desk.out?.length && sent > 0.12 && Math.random() < dt * 26) { fire(desk.out.shift(), 1.25); }
      }
      S.uKey.value.set(KEY.x[Math.max(0, letter)], KEY.y - 7, key, 0);
      while (pulses.length && pulses[0][1] < now) pulses.shift(); const p = pulses[0] && pulses[0][0] <= now ? pulses[0] : null, want = p ? p[2] : 0; voice += (want - voice) * ease(dt, want > voice ? 60 : 17); if (p) kick = p[3];
      shot.forEach((s, i) => { const o = S.uShot.value[i]; if (s.on) { s.age += dt; s.v *= Math.exp(-dt * 0.9); s.s += s.v * dt * L.k; if (s.age > 1.5) s.on = false; } o.set(s.row ?? 0, s.s ?? 0, s.on ? smooth(s.age / 0.06) * (1 - ramp(s.age, 0.9, 1.5)) : 0, 7.4); });

      // ---- the pointer: the rows of stone under it give way when it moves
      ctx.hit(120, spot); const m = ramp(q, LEAVE[0], LEAVE[1]), hx = S.uHead.value.x, hz = S.uHead.value.z || 1, over = !small && mouse.on && spot.x > hx + 60 * hz && spot.x < hx + 980 * hz, speed = Math.hypot(mouse.tx - px, mouse.ty - py) / Math.max(dt, 0.004); px = mouse.tx; py = mouse.ty;
      if (over && !still) { poke.y = (spot.y - S.uHead.value.y) / hz; poke.a = Math.max(poke.a, clamp(speed * 0.42)); } poke.a *= Math.exp(-dt * 5.5); tap.a *= Math.exp(-dt * 3.6);

      // ---- the slips in the stone. The breaks it always has twitch now and then
      if (!still && time > twitchAt) { twitch = twitch ? 0 : 1 + Math.floor(Math.random() * 40); twitchAt = time + (twitch ? rand(0.05, 0.13) : rand(1.6, 4.4)); }
      const quake = sending ? (1 - ramp(sent, 0.5, 1.7)) * (0.55 + 0.45 * Math.sin(sent * 37)) * smooth(sent / 0.06) : 0, land = still || t > 3 ? 0 : 1 - ramp(t, 0.85, 1.6), tick = Math.floor(time * 15); breaks(1 - m);
      J[3].set(MOUTH + 6, 74 + 60 * voice, 82 * voice * (1 - m), 20 + Math.floor(kick)); J[4].set(510, 420, (150 * quake + 170 * land) * (1 - 0.8 * m), 30 + (tick % 50)); J[5].set(poke.y, 30, 58 * poke.a * (1 - 0.85 * m), 60 + (Math.floor(time * 11) % 40)); J[6].set(tap.y, 70 + 170 * (1 - tap.a), 120 * tap.a * (1 - m), 110 + (tick % 30));
      plate += (mix(12, 5, m) + 15 * voice + 34 * quake + 26 * tap.a - plate) * ease(dt, 16); S.uPlate.value = still ? 12 : plate;

      // ---- the head, whole or in pieces. Opening it moves the pieces apart from the middle of the pile
      const [ox, oy, k0] = at.head, [k1, gap, mid] = at.open, k = mix(k0, k1, m); let pile = 0; for (let i = 0; i < 4; i++) { opened[i] = still ? 0 : ramp(q, ...OPEN[i]); S.uGap.value[i] = opened[i]; pile += opened[i] * gap; }
      const X = mix(ox, 960 - AXIS[0] * k1, m), Y = mix(oy, mid - (1010 * k1 + pile) / 2 - 8 * k1, m), any = Math.max(...opened); S.uHead.value.set(X, Y, k); S.uOpen.value = smooth(any * 3); inside.visible = any > 0.001 || t < 3;
      look += ((still ? 0 : mouse.x * 2.6 * RAD) - look) * ease(dt, 4); turn = still ? 0 : Math.sin(clamp((q - TURN[0]) / (TURN[1] - TURN[0])) * Math.PI / 2) * TURN[2]; const free = ramp(q, 0.12, 0.26), out = Math.max(tall ? 900 : 1500, V.h * ctx.W / ctx.H / 2 + 780); let down = 0;   // out: beyond the edge of the window, however wide that is
      for (let i = 0; i < 4; i++) near[i] += ((desk.over === i && opened[i] > 0.6 ? 1 : 0) - near[i]) * ease(dt, 7);   // the name you point at turns the two pieces beside it
      for (let i = 0; i < 5; i++) { const late = still || t > 3 ? 0 : 1 - settle(clamp((t - 0.1 - 0.13 * [2, 0, 3, 1, 4][i]) / 0.95)), side = i % 2 ? 1 : -1; S.uSlab.value[i].set(side * out * late, down, look + side * late * 0.5 + free * (0.36 * Math.sin(turn - i * 0.62) + 0.045 * Math.sin(time * 0.7 - i * 0.8) + 0.2 * ((near[i] ?? 0) - (near[i - 1] ?? 0)))); if (i < 4) down += opened[i] * gap; }
      back.visible = m > 0 || t < 3;

      // ---- the names: one in each gap, with its Morse code drawn through the stone
      const row = tall ? SIGN.tall : SIGN.wide; let y = Y; S.uDeep.value = 0; S.uThin.value = tall ? 2 : 3.3; threads.visible = any > 0.01 && !tall;
      for (let i = 0; i < 4; i++) { const g = opened[i] * gap, yy = y + CUT[i + 1] * k + g / 2; y += g; S.uThread.value[i].set(486, 1376, yy, ramp(opened[i], 0.5, 1)); sign(i, ctx, row[0], yy + (tall ? 5 : 0), 0, ramp(opened[i], 0.55, 1)); }

      hold(ctx, 0, Math.min(come < 1 ? ramp(come, 0.86, 0.99) : ramp(show, 0.45, 0.9), 1 - ramp(V.away, 0.06, 0.42)));
    },
  };
}

export default { background: 0x0d0c0b, wide: WIDE, tall: TALL, phone: PHONE, build, still: lay, art: { paper: ['paper.avif'], type: ['type.avif', 'sharp'], typeTall: ['type_tall.avif', 'sharp'], head: ['head.avif', 'sharp'], depth: ['head.bin', 'bytes'], grain: ['grain.png', 'image'] } };

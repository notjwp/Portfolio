// Multilingual RAG Chatbot: Hermes asks, the library is searched, and the answer comes with its page. He is made of letters from seven scripts himself.
import { InstancedBufferGeometry, InstancedBufferAttribute, InstancedInterleavedBuffer, InterleavedBufferAttribute, BufferAttribute, Vector2, Vector3, Vector4, DoubleSide } from 'three';
import { ease, clamp, mix, smooth, ramp, rand } from '../lib/stage.js';
import * as glsl from './shaders.js';
import { WIDE, TALL, PHONE, NEXT, BEAT, SPELL, SAY, LEAF, FIVE } from './story.js';
import { strip, leaf, pages, layPath, between } from './scrolls.js';
import art from './art.json';
import { DESK } from '../lib/leaf.js';

const NODES = [[352.5, 151.4], [431.9, 111], [520, 97], [608.1, 111], [687.5, 151.4], [780.4, 266.1], [804.3, 362.1]];
// the words on the scroll, top to bottom, and the script each one belongs to
const ROWS = [617, 658.5, 700.6, 742.73, 786, 826.5, 868.5], SCRIPT = [5, 1, 6, 0, 2, 3, 4], REST = 2, MID = [1342, 492];

function build(ctx) {
  const { U, T, raw, sheet, layer, table, mouse, hit, small } = ctx, n0 = () => ({ value: 0 });
  const S = {
    uDim: n0(), uMelt: n0(), uGhost: { value: 1 }, uForm: n0(), uWake: n0(), uJaw: n0(), uGlow: n0(), uBeat: { value: new Vector3() }, uLens: { value: new Vector4(0, 0, 0, 3) }, uTouch: { value: new Vector4(0, 0, 0, 120) }, uRow: { value: 1 }, uPage: { value: 1 }, uSaid: { value: 1 },
    uLit: { value: [0, 0, 0, 0, 0, 0, 1] }, uRay: { value: new Vector3(1, 0, 0) }, uArrow: { value: 1 }, uBar: { value: new Vector2(ROWS[REST], 18) }, uGaps: { value: new Vector4(...art.gaps) }, tPaper: T.paper, tHermes: T.hermes, tHalo: T.halo, tBend: T.bend, tAtlas: T.atlas,
  };

  layer(sheet([[...DESK, 0]]), glsl.flatVert, glsl.paperFrag, { ...S, tType: T.type }, 0, { transparent: false });
  layer(sheet([[1090, 290, 1594, 694, 10]]), glsl.flatVert, glsl.plateFrag, { ...S, tLibrary: T.library }, 1);
  layer(sheet([[0, 0, 1920, 1200, 0]]), glsl.flatVert, glsl.typeFrag, { ...S, tType: T.type }, 2);
  layer(sheet([[190, 52, 850, 712, 8]]), glsl.flatVert, glsl.haloFrag, S, 3);
  layer(sheet([[120, 140, 940, 1165]], 82, 102), glsl.hermesVert, glsl.hermesFrag, S, 4);
  layer(sheet(NODES.map(([x, y], i) => [x - 24, y - 24, x + 24, y + 24, x, y, i])), glsl.nodeVert, glsl.nodeFrag, S, 5);
  layer(sheet([[692, 600, 912, 900, 24]]), glsl.flatVert, glsl.wordsFrag, { ...S, tWords: T.words }, 6);
  const lens = layer(sheet([[0, 0, 1920, 1200, 24]]), glsl.flatVert, glsl.lensFrag, S, 7);

  // ---- letters
  const quad = () => { const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); g.setIndex([0, 2, 1, 0, 3, 2]); return g; };
  const bits = new Int16Array(raw.letters), N = bits.length / 14, g = quad(), pack = new InstancedInterleavedBuffer(bits, 14); g.instanceCount = N;
  for (const [name, size, at] of [['aHome', 4, 0], ['aAB', 4, 4], ['aCD', 4, 8], ['aTag', 2, 12]]) g.setAttribute(name, new InterleavedBufferAttribute(pack, size, at));
  const type_ = layer(g, glsl.letterVert, glsl.letterFrag, S, 8);
  const b = quad(), breath = new Float32Array(26 * 4); for (let i = 0; i < 26; i++) breath.set([i % 2 ? 1 : -1, i / 26 + rand(0, 0.02), Math.random(), Math.floor(rand(0, 56))], i * 4);
  b.setAttribute('aBreath', new InstancedBufferAttribute(breath, 4)); b.instanceCount = 26; const breathing = layer(b, glsl.breathVert, glsl.letterFrag, S, 9);
  // where there is something to look at through the lens
  const map = new Uint8Array(96 * 60); for (let i = 0; i < N; i++) map[Math.floor(bits[i * 14 + 1] / 16 / 20) * 96 + Math.floor(bits[i * 14] / 16 / 20)] = 1;

  // ---- the question, the library, the page
  const solid = { depthTest: true, depthWrite: true, side: DoubleSide }, laid = table(512, 1), { total, gate } = layPath(laid.data), END = total + SAY.long; laid.t.needsUpdate = true;
  const uSay = { value: new Vector4(0, SAY.long, SAY.high, total) }, ribbon = layer(strip(small), glsl.sayVert, glsl.sayFrag, { ...S, tPath: laid.uniform, tSay: T.say, uSay, uGate: { value: gate } }, 10, solid);
  const P = { uRush: n0(), uWall: n0(), uDrop: n0(), uPick: n0(), uGone: n0(), uFront: n0(), uMid: { value: new Vector3(MID[0] - 960, 600 - MID[1], 0) }, uRow5: { value: new Vector2() }, uTouch: { value: new Vector4() } };
  const shelves = layer(pages(small), glsl.pageVert, glsl.pageFrag, { ...P, tPages: T.shelf }, 11, solid);
  const L = { uAt: { value: new Vector4() }, uLie: { value: new Vector4() }, uInk: n0(), uFade: n0(), uRim: n0(), uLow: n0(), uMark: { value: art.line } }, one = layer(leaf(small), glsl.leafVert, glsl.leafFrag, { ...L, tLeaf: T.found }, 12, solid), at = [];

  let born = 0, pick = REST, next = 3200, lead = 0, speak = -1, nextWord = 0, talk = 0; const p = { x: 0, y: 0 }, lit = S.uLit.value, on = (v, [a, z]) => ramp(v, a, z), even = (v, [a, z]) => clamp((v - a) / (z - a));
  return {
    calm() { born = null; speak = -1; lead = 0; S.uJaw.value = S.uGlow.value = 0; uSay.value.x = 0; S.uBeat.value.set(0, 0, 0); pick = REST; lit.fill(0); lit[6] = 1; S.uBar.value.set(ROWS[REST], 18); S.uWake.value = 0; S.uRay.value.set(1, 0, 0); S.uArrow.value = 1; },
    // a click makes him say it again
    click(now) { if (speak < 0) nextWord = now; },
    frame(now, dt, V) {
      if (born === 0) { born = now; nextWord = now + 6000; }
      const q = V.p, melt = on(q, BEAT.melt) * (1 - on(q, BEAT.back)); let form = 0; for (let i = 0; i < SPELL.length - 1; i++) if (q > SPELL[i][0]) form = mix(SPELL[i][1], SPELL[i + 1][1], clamp((q - SPELL[i][0]) / (SPELL[i + 1][0] - SPELL[i][0])));
      const t = born === null ? 0 : (now - born) / 1000, wake = smooth(t / 2.5), top = q < BEAT.say[0], quiet = top || q > 0.988;
      S.uDim.value = V.dim; S.uMelt.value = melt; S.uForm.value = form; S.uGhost.value = Math.max(1 - clamp(form * 2.2), ramp(form, 4.55, 5)); S.uWake.value = wake * (1 - clamp(melt * 6)); breathing.visible = S.uWake.value > 0.01;
      // a slow, uneven wingbeat
      const beat = Math.sin(t * 1.9) * 0.6 + Math.sin(t * 0.83 + 1) * 0.4 - 0.4 * Math.sin(1);
      S.uBeat.value.set(born === null ? 0 : wake * (0.022 + 0.058 * beat - 0.022), t * 1.1, wake);

      // ---- ask. At the top of the page he says it by himself now and then; scrolling takes over from wherever the ribbon is
      const scroll = even(q, BEAT.say) * END; let run = scroll;
      if (born !== null) {
        if (top && speak < 0 && now >= nextWord) speak = now;
        if (speak >= 0 && top) { const f = (now - speak) / 8200; run = clamp(f) * END; lead = run; if (f >= 1) { speak = -1; lead = 0; nextWord = now + 15000; } }
        else { if (speak >= 0) { speak = -1; nextWord = now + 15000; } lead *= Math.exp(-dt * 3.5); if (Math.abs(lead) < 1) lead = 0; run = scroll + lead; }
      }
      uSay.value.x = run; const asking = run > 0 && run < END; ribbon.visible = asking;
      talk += ((asking && run < SAY.long + 60 ? 0.62 + 0.38 * Math.sin(now / 71) * Math.sin(now / 193) : 0) - talk) * ease(dt, 14); S.uJaw.value = born === null || talk < 0.004 ? 0 : talk;
      const glow = Math.max(even(q, BEAT.glow), clamp((run - total + 20) / 1000)); S.uGlow.value = q > 0.6 || (!asking && q < BEAT.glow[0]) ? 0 : glow;

      // ---- search
      const busy = q > BEAT.rush[0] && q < BEAT.gone[1]; shelves.visible = busy;
      if (busy) {
        P.uRush.value = even(q, BEAT.rush); P.uWall.value = even(q, BEAT.wall); P.uDrop.value = even(q, BEAT.drop); P.uPick.value = even(q, BEAT.pick); P.uGone.value = even(q, BEAT.gone); P.uFront.value = even(q, BEAT.front) * 1650; P.uRow5.value.set(...FIVE[ctx.tall ? 'tall' : 'wide']);
        const c = P.uTouch.value; hit(190, p); const f = 1 - 190 / U.uHome.value.z, wx = p.x * f + U.uHome.value.x * (1 - f), wy = p.y * f + U.uHome.value.y * (1 - f); c.x = wx - MID[0]; c.y = MID[1] - wy; c.z += ((mouse.on ? 1 : 0) - c.z) * ease(dt, 6);
      }
      // ---- cite
      const list = LEAF[ctx.tall ? 'tall' : 'wide']; one.visible = q > list[0][0] && q < BEAT.fade[1];
      if (one.visible) {
        between(list, q, at); const [, x, y, z, w, rx, ry, rz, open] = at, land = ramp(q, list.at(-2)[0], list.at(-1)[0]), line = (art.line - 0.5) * 1.25 * w, shut = on(q, BEAT.close);
        L.uAt.value.set(x, mix(list.at(-2)[2], 0, land) === y ? mix(list.at(-2)[2] + line, 1110, land) : y + line, z, w); L.uLie.value.set(rx, ry, rz, mix(open, 0.03, shut)); L.uInk.value = even(q, BEAT.mark); L.uFade.value = on(q, BEAT.fade); L.uLow.value = mix(0.8, 1, ramp(q, BEAT.front[0], BEAT.front[0] + 0.01)); L.uRim.value = ramp(q, BEAT.front[0], BEAT.front[0] + 0.006) * (1 - on(q, BEAT.gone));
      }
      const before = q < 0.4; S.uPage.value = before || q > BEAT.close[0] ? 1 : 0; S.uRow.value = before ? 1 : even(q, BEAT.row); S.uSaid.value = before ? 1 : even(q, BEAT.said);

      hit(24 * U.uSep.value, p);
      // ---- the word being looked up: changes on its own, or when a script or a word is pointed at. While he speaks it is A, then 文
      let over = -1; if (mouse.on && quiet && !(V.door > 0.1)) { NODES.forEach(([x, y], i) => { if (Math.hypot(p.x - x, p.y - y) < 30) over = SCRIPT.indexOf(i); }); if (Math.abs(p.x - 802) < 74 && p.y > 598 && p.y < 890) ROWS.forEach((y, i) => { if (Math.abs(p.y - y) < 21) over = i; }); }
      if (born !== null) { if (over >= 0) { pick = over; next = now - born + 1800; } else if (asking) { pick = run < gate ? 0 : REST; next = now - born + 3000; } else if (!quiet || V.door > 0.1) { pick = REST; next = now - born + 3000; } else if (now - born > next) { pick = (pick + 1) % 7; next = now - born + (pick === REST ? 3600 : 1500); } }
      const k = ease(dt, 11); for (let i = 0; i < 7; i++) lit[i] += ((SCRIPT[pick] === i ? 1 : 0) - lit[i]) * k;
      S.uBar.value.x += (ROWS[pick] - S.uBar.value.x) * k; S.uArrow.value = lit[6] > 0.995 ? 1 : lit[6]; if (lit[6] > 0.995) lit[6] = 1;
      const [nx, ny] = NODES[SCRIPT[pick]], d = Math.hypot(nx - 520, ny - 382); S.uRay.value.set((nx - 520) / d, (ny - 382) / d, lit[SCRIPT[pick]]);

      // ---- the lens
      const cell = map[Math.floor(p.y / 20) * 96 + Math.floor(p.x / 20)], want = mouse.on && quiet && !asking && !(V.door > 0.1) && cell && over < 0 && !(p.x > 690 && p.x < 915 && p.y > 590 && p.y < 900) ? (ctx.tall ? 64 : 108) : 0;
      const G = S.uLens.value, m = ease(dt, 16); if (G.z < 1) { G.x = p.x; G.y = p.y; } G.x += (p.x - G.x) * m; G.y += (p.y - G.y) * m; G.z += (want - G.z) * ease(dt, 10); if (G.z < 0.5 && !want) G.z = 0; lens.visible = G.z > 1;
      // ---- and once they are loose, the letters move out of its way
      const C = S.uTouch.value, free = form > 0.2 && form < 4.6 && mouse.on; if (free) hit(60, p); C.x += (p.x - C.x) * m; C.y += (p.y - C.y) * m; C.z += ((free ? 1 : 0) - C.z) * ease(dt, 5);
      type_.visible = melt > 0.001 || lens.visible;
    },
  };
}

export default { art: { paper: ['paper.avif'], type: ['type.avif'], hermes: ['hermes.avif'], halo: ['halo.avif'], words: ['words.avif'], library: ['library.avif'], atlas: ['atlas.png', 'sharp'], bend: ['bend.png', 'field'], say: ['say.avif', 'sharp'], shelf: ['pages.avif', 'sharp'], found: ['leaf.avif', 'sharp'], letters: ['letters.bin', 'bytes'] }, wide: WIDE, tall: TALL, phone: PHONE, right: 1080, next: NEXT, background: 0x0d0c0b, build };

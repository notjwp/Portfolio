// One canvas for any number of posters: loading, camera, scroll, pointer and frame pacing.
// What each poster actually does lives in its own folder.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Mesh, BufferGeometry, BufferAttribute, ShaderMaterial, Texture, DataTexture,
  RGBAFormat, FloatType, NearestFilter, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, Vector2, Vector3, Vector4, Box2, NormalBlending, DoubleSide,
} from 'three';
import { buildTours } from './tour.js';
import { file } from './art.js';

const FOV = 30, LATE = 6000;   // LATE: when the still comes up if the scene is not there yet, see posters.css
export const TAN = Math.tan((FOV * Math.PI) / 360), RAD = Math.PI / 180;
export const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const ramp = (v, a, b) => smooth((v - a) / (b - a));
export const rand = (a, b) => a + Math.random() * (b - a);
export const query = new URLSearchParams(location.search);

// Every layer sits in poster units (1920 x 1200, y down). A layer lifted to height z is also
// shrunk towards the home camera, so from the front the page always looks exactly like the poster.
export const LIFT = /* glsl */ `
  uniform vec3 uHome;   // home camera: poster x, poster y, distance
  uniform vec4 uLeaf;   // the edges of the sheet: left, top, right, bottom (see leaf.js)
  vec3 lift(vec2 p, float z) { vec2 q = mix(p, uHome.xy, z / uHome.z); return vec3(q.x - 960., 600. - q.y, z); }
  vec4 seen(vec3 w) { return projectionMatrix * viewMatrix * vec4(w, 1.); }
  vec4 place(vec2 p, float z) { return seen(lift(p, z)); }`;

// ---- depth, for a page whose stops say `deep: 1`. The cursor carries the camera sideways past the page, as if you leaned over to look round it.
// Text is the point that keeps still; what is behind it swings one way, what is in front the other. Real height does this by itself, and a layer can be
// given more with { far }: poster units towards you (behind the page if negative), a number or a line of GLSL. It is not there when the cursor is in the middle
export const SWING = 0.15, FLOOR = -400;   // how far a layer moves for each unit of depth with the cursor at the edge of the window, and how deep the paper lies
// the paper is a shallow box: the frame stays where it is, the floor of each panel [x0, x1] lies deeper
export const tray = (...panels) => `${FLOOR}. * smoothstep(20., 320., vP.y - uLeaf.y) * smoothstep(20., 320., uLeaf.w - vP.y) * (${panels.map(([a, b]) => `smoothstep(${a}., ${a + 300}., vP.x - uLeaf.x) * smoothstep(${1920 - b}., ${1920 - b + 300}., uLeaf.z - vP.x)`).join(' + ')})`;
// Pictures are fetched and unpacked in a worker, away from the scrolling; if there can be no worker it happens here
const unpack = async ({ url, bytes, scale }) => {
  const got = await fetch(url); if (!got.ok) throw new Error(`${got.status} ${url}`);
  if (bytes) { const raw = await got.arrayBuffer(), h = new Uint8Array(raw, 0, 2); return h[0] === 31 && h[1] === 139 ? typeof DecompressionStream === 'undefined' ? unzip(raw) : new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : raw; }
  const opt = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, b = await createImageBitmap(await got.blob(), opt);
  if (scale === 1) return b;
  const less = await createImageBitmap(b, { ...opt, resizeWidth: Math.round(b.width * scale), resizeHeight: Math.round(b.height * scale), resizeQuality: 'high' });
  b.close(); return less;
};
// phones from before 2023 cannot unzip by themselves. The worker does not know this function: it fails there, and the work is done here
const unzip = async (raw) => { const { gunzipSync } = await import('three/examples/jsm/libs/fflate.module.js'), out = gunzipSync(new Uint8Array(raw)); return out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength); };
const jobs = new Map(); let helper = null, jobId = 0;
const here = (job, message) => { jobs.delete(message); unpack(job.ask).then(job.done, job.fail); };
try {
  helper = new Worker(URL.createObjectURL(new Blob([`const unpack = ${unpack}; onmessage = async ({ data }) => { try { const out = await unpack(data); postMessage({ id: data.id, out }, [out]); } catch (e) { postMessage({ id: data.id }); } };`], { type: 'text/javascript' })));
  helper.onmessage = ({ data }) => { const job = jobs.get(data.id); if (!job) return; if (data.out) { jobs.delete(data.id); job.done(data.out); } else here(job, data.id); };
  helper.onerror = () => { helper = null; for (const [id, job] of [...jobs]) here(job, id); };
} catch { helper = null; }
const once = (url, { bytes = false, scale = 1 } = {}) => {
  const ask = { id: ++jobId, bytes, scale, url: new URL(url, location.href).href };   // the worker has no address of its own to start from
  if (!helper) return unpack(ask);
  return new Promise((done, fail) => { jobs.set(ask.id, { ask, done, fail }); helper.postMessage(ask); });
};
const nextFrame = () => new Promise((r) => requestAnimationFrame(r)), wait = (ms) => new Promise((r) => setTimeout(r, ms));
// one lost request on a train must not cost the whole scene. A picture this browser cannot read stays unreadable, though
const load = async (url, how) => { for (let go = 0; ; go++) try { return await once(url, how); } catch (e) { if (go === 2 || e.name === 'InvalidStateError') throw e; await wait(500 * 3 ** go); } };

// posters: [{ id (also its folder), length (screens x 100), own (it has a still of its own for tall windows), art, wide, tall, next?, background, build, ready? }]
// The page arrives in its still form (class "still"), which needs no code at all; Posters.astro takes that off again if there may be motion.
// phone: [[screens of scroll, how far the story is], ...]. In a tall window the scroll is not one even ride: every poster has a path of its own, and the word 'leaf' in it is
//   where its sheet of text (Leaf.astro) comes up over the picture. While that covers the window nothing is drawn, and behind it the next poster takes the place of this one.
//   Only where no sheet lies between two posters does the story carry on into the next one
// next: how the story carries on when another poster follows: { from, wide, tall } and one of
//   door                 the next one is seen through a door on this one, and the camera goes in
//   at, under: { seen }  the next one lies under this one, which clears away. Its scene does the clearing. seen: from when on there is something to see (0..1)
//   at, over: { full }   the next one is laid over this one and does that itself: V.come goes from 0 to 1. full: from when on nothing of this one is left
export function stage(posters) {
  const root = document.documentElement; root.classList.add('js', 'started'); try { sessionStorage.removeItem('again'); } catch { /* not allowed: nothing to forget */ }   // see Posters.astro
  // no motion, or no WebGL: the posters themselves, and on phones one page above the other
  const still = () => { root.classList.add('still'); root.classList.remove('turned'); root.style.width = ''; for (const p of posters) p.still?.(); };
  if (root.classList.contains('still')) return still();
  // it can also go wrong later: a picture does not arrive, or a phone takes the graphics memory back. Then everything the engine has set is taken off again,
  // or the sheets would stay where its long ride had put them, thousands of pixels below their pictures. You stay at the poster, or the line, you were at
  const life = { on: true, at: null }, leaves = [...document.querySelectorAll('.leaf')];
  const fall = (e) => {
    if (!life.on) return; life.on = false; console.error(e);
    const read = root.classList.contains('live') && leaves.find((n) => { const r = n.getBoundingClientRect(); return r.height > 1 && r.top < innerHeight / 2 && r.bottom > innerHeight / 2; }), top = read && read.getBoundingClientRect().top, at = life.at ?? location.hash.slice(1);
    root.classList.remove('live', 'chain', 'waiting'); delete root.dataset.at; for (const n of leaves) n.style.top = ''; still();
    if (read) scrollTo(0, scrollY + read.getBoundingClientRect().top - top); else if (at) document.getElementById(at)?.scrollIntoView();
  };
  run(posters, root, life, fall).catch(fall);
}

async function run(posters, root, life, fall) {
  const canvas = document.getElementById('stage'), main = document.querySelector('main'), ride = document.getElementById('ride');
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance' });
  renderer.autoClear = false; renderer.setScissorTest(true);
  canvas.addEventListener('webglcontextlost', () => fall(new Error('the graphics memory was taken away')));
  renderer.debug.onShaderError = () => { throw new Error('this graphics card cannot draw the scene'); };
  const small = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  // the small word at the bottom: how far the first page is, then "scroll"
  const cue = document.getElementById('cue'), word = (text) => { if (cue && cue.textContent !== text) cue.textContent = text; };
  if (posters.length > 1) root.classList.add('chain');
  // ---- one long ride. Each poster has a stretch of it, measured in screens of scroll
  // pos, all through this file: how far along that ride we are.   path: [scrollY, pos] at every point where the speed changes, in a tall window   cover: [from, to, which poster] while a sheet hides everything
  const chain = posters.length > 1, leaves = posters.map((p) => document.querySelector(`.leaf[data-for="${p.id}"]`)); let units = [], ends = [], start = [], total = 0, path = null, cover = [], tops = [];
  // PACE: how much of a screen you swipe for a screen of the story. On a phone the whole ride took 47 swipes
  const phone = root.classList.contains('phone'), PACE = phone ? 0.45 : 1;
  const runsOn = (i) => chain && !!posters[i].next && i < posters.length - 1 && (!tall || posters[i].phone.at(-1) !== 'leaf');
  const measure = () => {
    path = null; cover = []; start = []; tops = []; total = 0;
    if (!tall || !chain) { units = posters.map((p) => p.length / 100 - 1); ends = posters.map((p, i) => (runsOn(i) ? p.next.door?.at ?? p.next.at : 1)); units.forEach((u, i) => { start.push(total); total += u * ends[i]; }); const long = total * PACE; main.style.height = `${(long + 1) * 100}vh`; root.style.width = lying && far === 1 ? `${Math.round(long * H + innerWidth)}px` : ''; ride.style.width = far > 1 ? `${Math.round(long * H * far + root.clientWidth)}px` : ''; return; }
    root.style.width = ride.style.width = '';
    path = []; units = []; ends = []; let y = 0, shut = false;   // shut: a sheet still covers the window when this poster begins
    posters.forEach((p, i) => {
      const steps = p.phone.filter((v) => v !== 'leaf'); ends[i] = steps.at(-1)[1]; units[i] = steps.at(-1)[0] / ends[i]; start[i] = total; tops[i] = y + (shut ? H : 0); let from = y, last = 0, gone = 0;
      for (const v of p.phone) {
        if (v !== 'leaf') { shut = false; [last] = v; y = from + (last - gone) * H; path.push([y, total + v[1] * units[i]]); continue; }
        const n = leaves[i], tallness = n.offsetHeight; n.style.top = `${Math.round(y)}px`; const free = y + Math.max(0, tallness - H); cover.push([y, free, i]); path.push([free, path.at(-1)[1]]); from = y = free; gone = last; shut = true;
      }
      total += units[i] * ends[i];
    });
    main.style.height = `${Math.round(y + H)}px`;
  };
  // the page lies on its side on a phone that is held upright (class "turned", see Posters.astro and posters.css): then the way through it goes from right to left, and scrollX counts down from 0
  // far: more than 1 if "Desktop site" is switched on there. Then it is the body that scrolls, and everything is shown that much larger than it is laid out
  let lying = false, far = 1; const here = () => (far > 1 ? -document.body.scrollLeft : lying ? -scrollX : scrollY), to = (y) => (far > 1 ? document.body.scrollTo(-y, 0) : lying ? scrollTo(-y, 0) : scrollTo(0, y));
  const unit = () => PACE * (lying ? H * far : main.offsetHeight / (total * PACE + 1));
  const wanted = () => { if (!path) return clamp(here() / unit(), 0, total); const y = scrollY; let i = 0; while (i < path.length - 2 && y > path[i + 1][0]) i++; const [a, u] = path[i], [b, v] = path[i + 1]; return b > a ? mix(u, v, clamp((y - a) / (b - a))) : v; };
  // where to scroll to for this point of that story
  const yOf = (i, p) => { const want = start[i] + clamp(p, 0, ends[i]) * units[i]; if (!path) return want * unit(); if (p < 0.01) return tops[i]; const k = path.findIndex(([, v], n) => n && v >= want && v > path[n - 1][1]); if (k < 1) return topOf(i); const [a, u] = path[k - 1], [b, v] = path[k]; return mix(a, b, (want - u) / (v - u)); };
  // a tablet sees more to the sides than a phone: the picture must not reach into the text half (poster.right), which would be cut off there
  const held = (stops, { right }) => (tall && right ? stops.map((v) => { const w = Math.max(v.box[3] * (W / H), v.box[2]) * 1.03; return { ...v, box: [Math.min(v.box[0], right - w / 2), ...v.box.slice(1)] }; }) : stops);
  const topOf = (i) => (path ? tops[i] : start[i] * unit()), covered = () => cover.find(([a, b]) => b > a && scrollY >= a - 0.5 && scrollY <= b + 0.5);
  const section = (s) => { let i = 0; while (i < posters.length - 1 && s >= start[i + 1]) i++; return i; };
  const story = (i, s) => (units[i] ? clamp((s - start[i]) / units[i], 0, ends[i]) : 0);   // a page of one screen has nothing to scroll

  const lowest = document.body.appendChild(Object.assign(document.createElement('div'), { style: 'position:fixed;top:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none' })), MENU = 16;   // as high as the window is with all bars showing
  let foot = 0, W = 0, H = 0, tall = false, dpr = Math.min(devicePixelRatio || 1, small ? 1.75 : 2), hold = false;
  const ptr = { x: 0, y: 0, tx: 0, ty: 0, at: -1e9, on: false };
  const list = posters.map((poster) => ({ poster, state: 'off', fade: 0, edge: new Vector4(0, 0, 1920, 1200), tour: null, flat: null, V: {}, camera: new PerspectiveCamera(FOV, 1, 20, 20000), aim: new Vector3(), up: new Vector3(), lean: { x: 0, y: 0 }, slip: { x: 0, y: 0 }, mouse: { x: 0, y: 0, tx: 0, ty: 0, at: -1e9, on: false } }));

  // ---- textures. While something is on screen they go up a slice per frame, so scrolling never hitches
  const texture = async (image, kind, quick) => {
    const t = new Texture(image); t.flipY = false; t.premultiplyAlpha = false; t.colorSpace = NoColorSpace; t.needsUpdate = true;
    if (kind === 'id') { t.magFilter = t.minFilter = NearestFilter; t.generateMipmaps = false; }
    else if (kind === 'field') { t.minFilter = LinearFilter; t.generateMipmaps = false; }
    else { t.minFilter = LinearMipmapLinearFilter; t.anisotropy = aniso; }
    if (quick || image.width * image.height < 7e5) { if (!quick) await nextFrame(); renderer.initTexture(t); }
    else {
      const from = new Texture(image), box = new Box2(), to = new Vector2(), step = Math.ceil(7e5 / image.width); from.flipY = false;
      t.source.dataReady = false; t.mipmapsAutoUpdate = false; await nextFrame(); renderer.initTexture(t);
      for (let y = 0; y < image.height; y += step) {
        const end = Math.min(image.height, y + step); await nextFrame();
        box.min.set(0, y); box.max.set(image.width, end); renderer.copyTextureToTexture(from, t, box, to.set(0, y));
      }
      if (t.generateMipmaps) { await nextFrame(); t.mipmapsAutoUpdate = true; box.min.set(0, 0); box.max.set(image.width, 1); renderer.copyTextureToTexture(from, t, box, to.set(0, 0)); }
    }
    image.close?.(); return t;
  };

  // ---- the plain poster, for whenever a scene is not ready yet, and the door the next one is seen through
  const plain = (size, vertexShader, fragmentShader, uniforms) => {
    const [x0, y0, x1, y1] = size, g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([x0, y0, 0, x1, y0, 0, x0, y1, 0, x1, y1, 0]), 3)); g.setIndex([0, 2, 1, 1, 2, 3]);
    const m = new Mesh(g, new ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthTest: false, depthWrite: false, side: DoubleSide })); m.frustumCulled = false; const s = new Scene(); s.add(m); return { s, u: uniforms };
  };
  const flat = plain([-2000, 0, 3920, 1200], 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(vP.x - 960., 600. - vP.y, 0., 1.); }', 'precision highp float; uniform sampler2D tMap; uniform float uA; uniform vec4 uLeaf, uBox; varying vec2 vP; void main() { if (vP.x < uLeaf.x || vP.x > uLeaf.z) discard; gl_FragColor = vec4(texture2D(tMap, vec2(1. - abs(1. - abs((vP.x - uBox.x) / uBox.z)), (vP.y - uBox.y) / uBox.w)).rgb, uA); }', { tMap: { value: null }, uA: { value: 1 }, uLeaf: { value: new Vector4() }, uBox: { value: new Vector4() } });
  const door = plain([-1, -1, 1, 1], `uniform vec4 uSpot, uFit; varying vec2 vL;   // spot: x, y, z, turn   fit: half width, half height, corner, reach
    void main() { vL = position.xy * uFit.w; float c = cos(uSpot.w), s = sin(uSpot.w); vec2 p = uSpot.xy + vec2(c * vL.x - s * vL.y, s * vL.x + c * vL.y); gl_Position = projectionMatrix * viewMatrix * vec4(p.x - 960., 600. - p.y, uSpot.z, 1.); }`,
    `precision highp float; uniform vec4 uFit; uniform vec3 uTint; uniform float uA, uVeil, uBend; varying vec2 vL;
    void main() {
      vec2 l = vL; if (uBend > 0.) { vec2 b = vec2(l.x, uBend - l.y); l = vec2(atan(b.x, b.y) * uBend, uBend - length(b)); }
      vec2 q = abs(l) - uFit.xy + uFit.z; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uFit.z, w = length(vec2(dFdx(d), dFdy(d))) * .8 + 1e-6;
      gl_FragColor = vec4(uTint, max(uVeil, uA * (1. - smoothstep(-w, w, d))));
    }`, { uSpot: { value: new Vector4() }, uFit: { value: new Vector4() }, uTint: { value: new Vector3() }, uA: { value: 0 }, uVeil: { value: 0 }, uBend: { value: 0 } });

  // ---- a poster's own little world
  const world = (it) => {
    const U = { uHome: { value: new Vector3(960, 600, 2239) }, uSep: { value: 0 }, uTime: { value: 0 }, uPx: { value: 1 }, uSwing: { value: new Vector2() }, uLeaf: { value: new Vector4(0, 0, 1920, 1200) }, uDesk: { value: 1 } };
    const scene = new Scene(), { camera, mouse } = it;
    // rects: [x0, y0, x1, y1, ...extra numbers handed to the shader as "more"]
    const sheet = (rects, cols = 1, rows = 1) => {
      const n = rects[0].length - 4, pos = [], more = [], idx = [];
      for (const [x0, y0, x1, y1, ...m] of rects) {
        const base = pos.length / 3;
        for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { pos.push(mix(x0, x1, i / cols), mix(y0, y1, j / rows), 0); more.push(...m); }
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = base + j * (cols + 1) + i, b = a + cols + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      }
      const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      if (n) g.setAttribute('more', new BufferAttribute(new Float32Array(more), n));
      g.setIndex(idx); return g;
    };
    const layer = (geometry, vertexShader, fragmentShader, uniforms, order, { far, ...opts } = {}) => {
      if (far !== undefined) vertexShader = vertexShader.replace(/void\s+main\s*\(\s*\)/, 'void main_()') + `\n  uniform vec2 uSwing; uniform float uFar; void main() { main_(); gl_Position.xy += uSwing * (${typeof far === 'number' ? 'uFar' : far}); }`;
      const m = new Mesh(geometry, new ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...U, uFar: { value: typeof far === 'number' ? far : 0 }, ...uniforms }, transparent: true, blending: NormalBlending, depthTest: false, depthWrite: false, ...opts }));
      m.frustumCulled = false; m.renderOrder = order; m.matrixAutoUpdate = false; scene.add(m); return m;
    };
    const table = (w, h) => { const data = new Float32Array(w * h * 4), t = new DataTexture(data, w, h, RGBAFormat, FloatType); t.magFilter = t.minFilter = NearestFilter; t.needsUpdate = true; return { data, t, uniform: { value: t } }; };
    // where the pointer lands on a sheet lifted to height z, in poster units. far: the extra depth that sheet has
    const ray = new Vector3(), dir = new Vector3(), aimed = (z, o) => { ray.set(mouse.tx, mouse.ty, -0.5).unproject(camera); dir.set(mouse.tx, mouse.ty, 0.5).unproject(camera).sub(ray); return o.copy(ray).addScaledVector(dir, (z - ray.z) / dir.z); }, spot = new Vector3();
    const hit = (z, out = {}, far = 0) => {
      aimed(z, spot); const h = U.uHome.value, f = z / h.z;
      out.x = (spot.x + 960 - h.x * f) / (1 - f) - it.slip.x * far; out.y = (600 - spot.y - h.y * f) / (1 - f) - it.slip.y * far; return out;
    };
    const ctx = { renderer, scene, camera, U, T: it.T, raw: it.raw, sheet, layer, table, mouse, hit, small, canvas, go, hand, get tall() { return tall; }, get W() { return W; }, get H() { return H; }, get dpr() { return dpr; } };
    Object.assign(it, { U, scene, hit, show: it.poster.build(ctx) }); it.fit();
  };

  // ---- the camera. Everything about the view is worked out for the poster you are in; the one inside its door sees the same view, scaled
  const across = new Vector3(0, 0, 1), RZ = new Vector3();
  for (const it of list) Object.assign(it, {
    // the sheet reaches the edges of the window; k: how far it has got (it is its own size while it is small, inside the poster before)
    leaf(k, desk) { const h = it.home, w = (h.h * W) / H, o = it.edge; o.set(Math.min(0, h.x - w / 2), Math.min(0, h.y - h.h / 2), Math.max(1920, h.x + w / 2), Math.max(1200, h.y + h.h / 2, it.low ?? 0)); if (k < 1) o.set(o.x * k, o.y * k, mix(1920, o.z, k), mix(1200, o.w, k)); if (it.U) { it.U.uLeaf.value.copy(o); it.U.uDesk.value = desk; } },
    // The bars of a phone's browser lie over the lower part of the window until you scroll. The very first view keeps clear of them, and of the menu;
    // while its sheet lies over the picture, where nobody sees it, the picture takes the whole window. The paper reaches down to the bars and follows them out
    clear(V) {
      const over = path && cover[0] ? (cover[0][0] + cover[0][1]) / 2 : 0, a = !foot || it !== list[0] ? 0 : over ? 1 - ramp(scrollY, over - H * 0.1, over + H * 0.1) : 1; it.low = 0; if (!a) return;
      const top = V.y - V.h / 2, unit = V.h / (H - foot * a), least = H + MENU - foot; V.h = unit * H; V.y = top + V.h / 2; it.low = top + unit * (least + clamp(scrollY, 0, H - least));
    },
    fit() { const h = it.home; if (it.U) it.U.uHome.value.set(h.x, h.y, h.h / 2 / TAN); it.leaf(1, 1); it.camera.aspect = W / H; },
    point() { const { mouse } = it; mouse.tx = ptr.tx; mouse.ty = ptr.ty; mouse.x = ptr.x; mouse.y = ptr.y; mouse.at = ptr.at; mouse.on = ptr.on && it === list[at]; },
    settle(D) { const { camera } = it; camera.up.copy(it.up); camera.lookAt(it.aim); camera.near = Math.max(D * 0.02, D - 2500); camera.far = Math.max(D * 1.2, D + 6000); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      // the camera moves sideways but the page it looks at stays in the middle: a slanted view, with nothing changed at the distance D
      const { lean, slip } = it, e = camera.projectionMatrix.elements; e[8] -= e[0] * lean.x; e[12] -= e[0] * lean.x * D; e[9] -= e[5] * lean.y; e[13] -= e[5] * lean.y * D; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      slip.x = -lean.x; slip.y = lean.y; it.U?.uSwing.value.set(-e[0] * lean.x, -e[5] * lean.y);
    },
    pose(now, p) {
      const V = it.V, { camera } = it; it.tour.at(p, V); it.clear(V); V.p = p; V.come = chain ? 1 : undefined; if (it.over !== undefined) V.dive = clamp((p - 1) / (it.over - 1)); it.point();
      const turn = (V.turn + ptr.x * V.sway + (small ? Math.sin(now / 2600) * 2 : 0)) * RAD, rise = (V.rise + ptr.y * V.sway * 0.6 + (small ? Math.sin(now / 3400) : 0)) * RAD, D = V.h / 2 / TAN, roll = -V.roll * RAD;
      const s = SWING * V.deep * (tall ? 0.6 : 1); it.lean.x = s * (ptr.x + (small ? 0.4 * Math.sin(now / 2600) : 0)); it.lean.y = s * (tall ? 0.45 : 0.8) * (ptr.y + (small ? 0.4 * Math.sin(now / 3400) : 0));
      it.aim.set(V.x - 960, 600 - V.y, V.z); it.up.set(0, 1, 0).applyAxisAngle(across, roll);
      camera.position.set(Math.sin(turn) * Math.cos(rise), Math.sin(rise), Math.cos(turn) * Math.cos(rise)).multiplyScalar(D).applyAxisAngle(across, roll).add(it.aim); it.settle(D);
    },
    // the same view, seen from inside the door of the poster before
    follow(from) {
      const { V } = from, { rot } = from.poster.next.door, d = V.spot, back = (v, o) => o.copy(v).sub(RZ.set(d.x - 960, 600 - d.y, d.z)).applyAxisAngle(across, rot * RAD).divideScalar(d.k);
      it.tour.at(0, it.V); it.V.p = 0; it.lean.x = from.lean.x; it.lean.y = from.lean.y; it.point(); back(from.aim, it.aim); back(from.camera.position, it.camera.position); it.up.copy(from.up).applyAxisAngle(across, rot * RAD); it.V.h = V.h / d.k; it.settle(it.V.h / 2 / TAN);
    },
    // seen: how much of the plain picture may show, when it has to stand in
    draw(now, dt, seen = 1) {
      const { V } = it;
      if (it.state === 'ready') { it.U.uTime.value = now / 1000; it.U.uSep.value = V.sep; it.U.uPx.value = V.h / (H * dpr); it.show.frame(now, dt, V); renderer.render(it.scene, it.camera); }   // uPx: poster units per pixel at the point of focus
      const a = it.state === 'ready' ? it.fade : 1; if (it.fade > 0 && it.state === 'ready') it.fade = Math.max(0, it.fade - dt * 3.5);
      if (a * seen <= 0) return;
      if (it.poster.dark && V.p > 0.03) { const u = door.u; tint(it.poster.background, u.uTint.value); u.uSpot.value.set(960, 600, 0, 0); u.uFit.value.set(1, 1, 0, V.h * 3 * Math.max(1, W / H)); u.uBend.value = 0; u.uVeil.value = smooth(a) * seen; renderer.render(door.s, it.camera); }   // its picture is of another moment: only its darkness, then
      else if (it.flat) { flat.u.tMap.value = it.flat.t; flat.u.uBox.value.fromArray(it.flat.box); flat.u.uA.value = smooth(a) * seen; flat.u.uLeaf.value.copy(it.edge); renderer.render(flat.s, it.camera); }
    },
  });

  // ---- getting a poster ready, and letting go of it
  const resting = async (it) => { for (const t0 = performance.now(); performance.now() - t0 < 5000 && it !== list[at] && !diving;) { if (performance.now() - moved > 160) return; await wait(40); } };
  const passed = (it) => Math.abs(list.indexOf(it) - at) > 1;   // you have gone somewhere else in the meantime
  const prepare = async (it, quick) => {
    it.state = 'loading'; it.step = 'unpack'; it.T = {}; it.raw = {}; const log = (it.log = {}), t0 = performance.now(), { art, ready } = it.poster, all = Object.entries(art); let done = 0;
    const got = await Promise.all(all.map(async ([name, [source, kind = 'art']]) => {
      const { url, less } = file(it.poster.id, source, small), data = await load(url, { bytes: kind === 'bytes', scale: small && kind === 'art' && !less ? 0.66 : 1 });
      done++; if (quick) word(`loading ${Math.round((done / all.length) * 100)}%`); return [name, kind, data];
    }));
    await ready?.(); log.unpack = performance.now() - t0; it.step = 'upload';
    // kind: art (smaller on phones) | sharp | field (smooth numbers) | id (exact numbers) | bytes | image (read by the code)
    for (const [name, kind, data] of got) { if (!quick && passed(it)) return drop(it); if (kind === 'bytes' || kind === 'image') it.raw[name] = data; else it.T[name] = { value: await texture(data, kind, quick) }; }
    log.upload = performance.now() - t0 - log.unpack;
    it.step = 'wait'; if (!quick) { await resting(it); if (passed(it)) return drop(it); }
    // a page that draws itself does so only for someone who arrives there first; after that its still is already on screen
    it.step = 'build'; const t1 = performance.now(); world(it); if (!quick && 'drawn' in it.show) it.show.drawn = 1; log.build = performance.now() - t1;
    // compile and draw every layer once into a single pixel, so the graphics card has met it before it matters.
    // Behind a running poster that is one layer per frame
    const layers = [...it.scene.children]; log.warm = []; it.camera.position.z = 3000; it.camera.updateMatrixWorld();
    if (quick) await renderer.compileAsync(it.scene, it.camera);
    for (const m of layers) {
      it.scene.children = [m]; if (!quick) { it.step = 'compile'; await renderer.compileAsync(it.scene, it.camera); await resting(it); await nextFrame(); } it.step = 'warm';
      const t2 = performance.now(), v = m.visible; m.visible = true; renderer.setViewport(0, 0, W, H); renderer.setScissor(0, 0, 1, 1); renderer.render(it.scene, it.camera); m.visible = v; log.warm.push(Math.round(performance.now() - t2));
    }
    it.scene.children = layers;
    it.state = 'ready'; it.step = ''; it.fade = quick ? 0 : 1; log.total = performance.now() - t0;
  };
  const drop = (it) => {
    it.state = 'off'; it.step = ''; const seen = new Set();
    it.scene?.traverse((m) => { if (!m.isMesh) return; m.geometry.dispose(); for (const u of Object.values(m.material.uniforms)) if (u.value?.isTexture) seen.add(u.value); m.material.dispose(); });
    for (const { value } of Object.values(it.T ?? {})) seen.add(value); for (const t of seen) t.dispose();
    for (const k of ['T', 'raw', 'scene', 'show', 'hit', 'U']) it[k] = null;
  };
  // the poster you are on, the one you are heading for, and (with room to spare) the one you came from
  let busy = false, heading = 1, liveSince = 0;
  const keep = (now) => {
    const far = small ? 1 : 2; list.forEach((it, i) => { if (it.state === 'ready' && (Math.abs(i - at) >= 2 || (Math.abs(i - at) >= far && i !== at + heading && !diving))) drop(it); });
    if (busy) return;
    const go = (it, job) => { busy = true; job(it).catch(async (e) => { console.error(e); if (navigator.onLine) it.bad = (it.bad ?? 0) + 1; if (it.state === 'loading') drop(it); await wait(3000); }).finally(() => { busy = false; }); };   // no connection: try again in a moment
    const here = list[at], near = list[at + heading];
    if (here.state !== 'ready' && !here.flat && chain) return go(here, picture);
    if (here.state === 'off' && !(here.bad > 4)) return go(here, (it) => prepare(it, false));
    if (here.state !== 'ready' || now - liveSince < 900 || !chain) return;
    if (near && !near.flat) return go(near, picture);
    if (near?.state === 'off' && !(near.bad > 4)) return go(near, (it) => prepare(it, false));
    const bare = list.find((it) => !it.flat); if (bare) go(bare, picture);
  };
  // its still, for whenever the scene is not ready. Some have a picture of their own for tall windows
  const picture = async (it) => {
    const own = tall && it.poster.own, { url, less } = file(it.poster.id, own ? 'tall.avif' : 'wide.avif', small), was = tall, t = await texture(await load(url, { scale: small && !less ? 0.5 : 1 }), 'art', false);
    if (was === tall) it.flat = { t, box: own ? [455, 0, 1010, 1200] : [-480, 0, 2880, 1200] }; else t.dispose();
  };

  // ---- size
  const resize = (force) => {
    if (!life.on) return;
    const lay = lying, now = root.classList.contains('turned'), w = now ? canvas.clientWidth : innerWidth, h = canvas.clientHeight || innerHeight;
    if (!force && now === lay && w === W && Math.abs(h - H) < 2) return;
    const was = tall, turned = W && chain && (was !== w / h < 0.85 || now !== lay), on = Math.max(shown, 0), stay = turned && [on, (pos - start[on]) / units[on]]; lying = now; far = now && root.classList.contains('desktop') ? +root.style.getPropertyValue('--far') : 1; W = w; H = h; tall = W / H < 0.85; foot = tall ? Math.max(0, H - lowest.offsetHeight) + MENU : 0; if (was !== tall) for (const it of list) { it.flat?.t.dispose(); it.flat = null; } renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    measure();
    // on a short phone the page steps back a little, so that its text (up to 935 from the middle) ends before the coins on the right edge begin: 34 px and a gap, see dial.css. The same in contact/desk.css
    const room = !tall && document.querySelector('.phone #dial') ? Math.min(W, (W / 2 - 39) * (1920 / 935)) : W;
    const side = tall ? 'tall' : 'wide', tours = buildTours(list.map(({ poster }, i) => { const next = runsOn(i) && poster.next; return { unit: units[i], door: next?.door, stops: held(next ? [...poster[side].filter((v) => v.at < next.from), ...next[side]] : poster[side], poster) }; }), room / H, TAN);
    list.forEach((it, i) => { it.tour = tours[i]; it.over = runsOn(i) ? it.poster.next.at : undefined; it.home = tours[i].home; it.fit(); });
    if (turned) { const back = () => { to(Math.ceil(yOf(stay[0], stay[1]))); pos = wanted(); }; back(); requestAnimationFrame(back); }   // a phone that is turned stays where it was
  };
  addEventListener('resize', () => resize());
  // the sheets grow when their letters arrive, or when someone wants them larger
  const grown = new ResizeObserver(() => { if (path && life.on) { measure(); if (covered()) pos = wanted(); } }); for (const n of leaves) if (n) grown.observe(n);

  // ---- pointer and keys
  let at = 0, diving = false, moved = -1e9, pos = 0;
  const point = (x, y) => { ptr.tx = (x / W) * 2 - 1; ptr.ty = 1 - (y / H) * 2; ptr.at = performance.now(); ptr.on = true; };
  const touch = (e) => (lying ? point(e.clientY / far, H - e.clientX / far) : point(e.clientX, e.clientY));
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') touch(e); }, { passive: true });
  if (!small) for (const n of ['touchstart', 'touchmove']) addEventListener(n, (e) => { const t = e.touches[0]; if (t) point(t.clientX, t.clientY); }, { passive: true });
  addEventListener('touchend', () => { ptr.on = false; }, { passive: true });
  document.addEventListener('mouseleave', () => { ptr.on = false; });
  // what is printed on the poster and can be followed, see pages.ts: while it lies there as it was printed. finger: it may land a little beside it
  const printed = (finger) => { const it = list[at]; if (tall || diving || it.state !== 'ready' || !it.poster.printed?.length || it.V.p > 0.05) return null; const { x, y } = it.hit(0, spotted); return it.poster.printed.find(({ box, touch }) => { const [a, b, c, d] = finger ? touch : box; return x > a && x < c && y > b && y < d; }); }, spotted = {};
  addEventListener('click', (e) => {
    if (e.target.closest?.('.leaf')) return; touch(e); const it = list[at]; if (it.state !== 'ready') return; it.point();
    const to = printed(small || e.pointerType === 'touch')?.href; if (!to) it.show.click?.(performance.now()); else if (to[0] === '#') go(to.slice(1)); else window.open(to, '_blank', 'noopener');
  });
  addEventListener('keydown', (e) => { const it = list[at]; if (it.state === 'ready') it.show.key?.(e); });

  // ---- jumping to another poster is a cut, not a ride through everything in between
  let cut = 0;
  const jump = (i) => { if (cut || !life.on) return; cut = performance.now() + 170; canvas.style.opacity = 0; to(Math.ceil(topOf(i))); };
  const go = (id) => { const i = posters.findIndex((p) => p.id === id); if (i < 0 || !chain || !life.on) return false; jump(i); history.replaceState(null, '', '#' + id); return true; }, hand = (on) => { wish = on; }, cursor = () => { const on = chain && (wish || (ptr.on && !small && !!printed())); if (cursor.on !== on) { cursor.on = on; canvas.style.cursor = on ? 'pointer' : ''; } }; let wish = false;
  addEventListener('hashchange', () => { const i = posters.findIndex((p) => '#' + p.id === location.hash); if (i >= 0) jump(i); });
  document.addEventListener('click', (e) => { const a = e.target.closest?.('a[href^="#"]'); if (a && go(a.hash.slice(1))) { e.preventDefault(); e.stopPropagation(); } }, true);

  // ---- on a phone one quick swipe back is enough: to the beginning of this poster, and from there to the one before. As far as you drag it if you take your time
  if (phone && chain) {
    let from = null; const along = (t) => (lying ? t.clientX / far : -t.clientY);   // grows on the way forward
    addEventListener('touchstart', (e) => { from = e.touches.length === 1 && !root.classList.contains('writing') && !e.target.closest?.('#dial') ? { a: along(e.touches[0]), t: performance.now(), pos: wanted() } : null; }, { passive: true });
    addEventListener('touchend', (e) => {
      if (!from || !life.on) return; const way = from.a - along(e.changedTouches[0]), i = section(from.pos), into = from.pos - start[i], fast = way / (performance.now() - from.t); from = null; if (way < 40 || fast < 0.22) return;
      const box = far > 1 ? document.body : root; box.style.overflow = 'hidden'; setTimeout(() => { box.style.overflow = ''; }, 200);   // or the swipe would roll on from there
      go(posters[into > 0.35 || !i ? i : i - 1].id);
    }, { passive: true });
  }

  // ---- frame
  const tint = (hex, o) => o.set((hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255), A = new Vector3(), B = new Vector3();
  const paint = (it, next, p, now, dt) => {
    const back = (o) => { renderer.setClearColor(o.poster.background, 1); renderer.clear(); };
    renderer.setViewport(0, 0, W, H); renderer.setScissor(0, 0, W, H); it.pose(now, p);
    const q = it.V.dive, { under, over } = it.poster.next ?? {};
    if (under && next) { const n = it.home, o = next.home, k = n.h / o.h, to = (it.V.next ??= {}); to.k = k; to.x = n.x - o.x * k; to.y = n.y - o.y * k; }   // where the next poster lies, in the measure of this one
    if (!q || !next) { back(it); it.leaf(1, 1); it.draw(now, dt); return; }
    if (under) { it.leaf(1, 1); next.leaf(1, 1); if (q > under.seen) { back(next); next.pose(now, 0); next.draw(now, dt); renderer.clearDepth(); } else back(it); it.draw(now, dt, 1 - ramp(q, 0.55, 0.85)); return; }
    if (over) { it.leaf(1, 1); next.leaf(1, 1); if (q < over.full) { back(it); it.draw(now, dt); renderer.clearDepth(); } else back(next); next.pose(now, 0); next.V.come = q; next.draw(now, dt, ramp(q, 0.3, 0.7)); return; }
    // on the way into the next poster: this one, the door, the next one inside it
    const d = it.poster.next.door, u = door.u, s = it.V.spot, open = ramp(q, ...d.open), seen = ramp(q, ...d.seen), veil = ramp(q, ...d.veil), [w0, h0, w1, h1, corner] = d.fit, hw = mix(w0, w1, open), hh = mix(h0, h1, open);
    const full = veil > 0.999 || (corner === w1 && open === 1 && hw > Math.hypot(W / H, 1) * it.V.h * 0.6);
    it.leaf(1, 1); next.leaf(ramp(q, 0.6, 0.97), ramp(q, mix(d.veil[0], d.veil[1], 0.35), Math.min(d.veil[1] + 0.02, 1)));
    if (full) back(next); else { back(it); it.draw(now, dt); }
    u.uSpot.value.set(s.x, s.y, s.z, d.rot * RAD); u.uFit.value.set(hw, hh, corner === w1 ? hw : corner, it.V.h * 3 * Math.max(1, W / H)); u.uBend.value = d.bend ?? 0;
    tint(d.tint, A).lerp(tint(next.poster.background, B), ramp(q, ...d.dark)); u.uTint.value.copy(A);
    if (!full) { u.uA.value = ramp(q, ...d.show); u.uVeil.value = veil; if (u.uA.value > 0) renderer.render(door.s, it.camera); }
    if (seen > 0) { renderer.clearDepth(); next.follow(it); next.draw(now, dt); if (seen < 1) { u.uA.value = 1 - seen; u.uVeil.value = 0; renderer.render(door.s, it.camera); } }
  };
  const frame = (now, dt) => {
    const want = wanted(), under = covered();
    if (under) {   // a sheet lies over everything: no need to draw, only to get the next poster ready
      if (cut) { cut = 0; canvas.style.opacity = ''; } heading = want >= pos ? 1 : -1; pos = want; const i = Math.min(under[2] + (scrollY > (under[0] + under[1]) / 2 ? 1 : 0), section(pos)); if (i !== at) { at = i; liveSince = now; } diving = false; tell(under[2]); if (!hold) keep(now); return false;
    }
    if (cut) { if (now >= cut) { cut = 0; pos = want; canvas.style.opacity = ''; } }
    else if (Math.abs(want - pos) > 4 && section(want) !== section(pos)) { cut = now + 170; canvas.style.opacity = 0; }
    else { const d = (want - pos) * ease(dt, 7); if (Math.abs(want - pos) > 0.004) { moved = now; heading = d > 0 ? 1 : -1; } pos = Math.abs(want - pos) < 0.0004 ? want : pos + d; }
    const k = ease(dt, 5), awake = ptr.on ? 1 : 0; ptr.x += (ptr.tx * awake - ptr.x) * k; ptr.y += (ptr.ty * awake - ptr.y) * k;
    const i = section(pos), it = list[i], next = list[i + 1]; paint(it, next, story(i, pos), now, dt);
    const inside = it.V.dive, on = inside > 0.6 ? i + 1 : i; if (on !== at) { at = on; liveSince = now; } diving = inside > 0 && inside < 1;
    if (heading > 0 && at === list.length - 1) heading = -1; if (heading < 0 && at === 0) heading = 1;
    root.classList.toggle('moved', pos > 0.075);
    tell(at); cursor();
    const bare = it.state !== 'ready' && !it.flat; if (bare !== waiting) { waiting = bare; root.classList.toggle('waiting', bare); word(bare ? 'loading' : 'scroll'); }
    if (!hold) keep(now); return true;
  };
  const tell = (at) => {
    if (shown !== at) { shown = at; root.dataset.at = life.at = posters[at].id; hand(false); canvas.setAttribute('aria-label', document.querySelector(`#${posters[at].id} img`).alt); root.dispatchEvent(new CustomEvent('poster', { detail: posters[at].id })); }
  };
  let shown = -1, waiting = false;

  // ---- keep it smooth: if frames start slipping, draw a little less sharply
  const meter = query.has('fps') ? document.body.appendChild(Object.assign(document.createElement('div'), { id: 'fps' })) : null;
  const FULL = small ? 30 : 60, LIMIT = small ? 20 : 8.9;   // a phone is asked for 50 frames a second at the very least, and is helped sooner
  let best = 99, slow = 0, count = 0, sum = 0, worst = 0, last = performance.now();
  const pace = (ms) => {
    if (ms > 100) return;
    count++; sum += ms; worst = Math.max(worst, ms);
    if (count < FULL) return;
    const avg = sum / count; best = Math.min(best, avg);
    if (meter) meter.textContent = `${Math.round(1000 / avg)} fps  worst ${worst.toFixed(1)} ms  ${dpr.toFixed(2)}x`;
    slow = avg > (small ? LIMIT : Math.max(best * 1.3, LIMIT)) ? slow + 1 : 0;
    if (slow >= (small ? 2 : 3) && dpr > 1) { dpr = Math.max(1, dpr - (small ? 0.25 : 0.2)); slow = 0; resize(true); }
    count = sum = worst = 0;
  };
  const loop = (now) => {
    if (!life.on) return;
    const ms = now - last; last = now;
    if (!document.hidden && !hold && frame(now, Math.min(ms / 1000, 0.05))) pace(ms);
    requestAnimationFrame(loop);
  };

  // ---- go. The first poster on screen is loaded straight away, the rest wait their turn
  resize(true);
  const first = posters.findIndex((p) => '#' + p.id === location.hash); if (first > 0 && here() < 2) to(Math.ceil(topOf(first)));
  pos = wanted(); at = section(pos);
  document.querySelectorAll('.flat').forEach((el) => el.classList.toggle('first', el.id === posters[at].id));
  if (query.has('test')) window.poster = {
    renderer, list, ptr, frame, jump, mouse: ptr, hold: (v) => { hold = v; }, prepare, where: (p, i = at) => (start[i] + p * units[i]) * unit(), topOf, get path() { return path; }, get cover() { return cover; }, get start() { return start; }, get units() { return units; }, get ends() { return ends; }, get total() { return total; }, get dpr() { return dpr; },
    view: { get p() { return story(at, pos); }, set p(v) { pos = start[at] + v * units[at]; }, get pos() { return pos; }, set pos(v) { pos = v; } },
    get at() { return at; }, get show() { return list[at].show; }, get V() { return list[at].V; }, get U() { return list[at].U; }, get scene() { return list[at].scene; }, get diving() { return diving; },
  };
  busy = true; await prepare(list[at], true); busy = false; while (root.classList.contains('turned') && !root.classList.contains('seen')) await wait(60); if (!life.on) return;   // the first poster begins when "Turn your phone" is gone, see Turn.astro
  if (chain) { flat.u.tMap.value = new Texture(); renderer.setScissor(0, 0, 1, 1); renderer.render(door.s, list[at].camera); renderer.render(flat.s, list[at].camera); }
  if (performance.now() > LATE && 'drawn' in list[at].show) list[at].show.drawn = 1;   // it took so long that the still is already there: carry on from that
  last = performance.now(); liveSince = last; pos = wanted(); frame(last, 0.001); word('scroll');
  root.classList.add('live');
  requestAnimationFrame((t) => { last = t; loop(t); });
}

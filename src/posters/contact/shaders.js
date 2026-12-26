import { LIFT } from '../lib/stage.js';
import { LEAF } from '../lib/leaf.js';
const INKS = /* glsl */ `
  precision highp float;
  const vec3 DARK = vec3(.051, .047, .043), BONE = vec3(.9098, .8941, .851), GOLD = vec3(.9412, .7255, .2275), PALE = vec3(1., .93, .74), SHADE = vec3(.058, .055, .051), ROYAL = vec3(.36, .22, .93);
  const vec2 SHEET = vec2(1920., 1200.);
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`;
// a number from 0 to 1 for every spot of ink, all equally likely: whatever is brighter than it gets a dot. The same coarse grain as the print
const DOTS = /* glsl */ `uniform sampler2D tGrain; float dotAt(vec2 p) { return smoothstep(-1.9, 1.9, (texture2D(tGrain, p / 742.).r - .5) / .17); }`;
// the page is printed line by line, along the Morse code.  slant: which way the lines run (cos, sin), how far apart they are
const SHOWN = /* glsl */ `
  #ifndef LEAF_SIZE
  #define LEAF_SIZE
  uniform vec4 uLeaf;
  #endif
  uniform vec3 uSlant; uniform float uShow, uAway;
  float shown(vec2 p) { if (uShow >= 1.) return 1.; vec2 q = p - vec2(960., 600.); float s = dot(q, uSlant.xy), m = 1130. - .8 * uLeaf.x, n = floor((q.y * uSlant.x - q.x * uSlant.y) / uSlant.z * 2. + .5); return smoothstep(-.03, .03, uShow * 1.72 - .06 - (s + m) / (2. * m) - .42 * hash(vec2(n, 3.)) - .18 * dotAt(p * 1.2)); }`;

export const paperVert = /* glsl */ `${LIFT} varying vec2 vP; void main() { vP = position.xy; gl_Position = place(vP, 0.); }`;
export const paperFrag = /* glsl */ `${INKS} ${DOTS} ${SHOWN}
  uniform sampler2D tPaper, tType; uniform float uOver; varying vec2 vP; ${LEAF}
  void main() { float there = shown(vP); if (uOver > .5) { if (there < .5) discard; there = 1.; } vec3 c = laid(leafText(leafAt(tPaper, vP), tType, vP, BONE, 1. - smoothstep(.05, .5, uAway)), tPaper, vP, DARK) * (1. - .38 * uAway); gl_FragColor = vec4(mix(DARK, c, there), 1.); }`;

// ---------------------------------------------------------------- the lettering. Two sheets, one for each shape of window
export const typeVert = /* glsl */ `${LIFT} uniform vec4 uBox; varying vec2 vP, vUv; void main() { vUv = position.xy; vP = mix(uBox.xy, uBox.zw, vUv); gl_Position = place(vP, 0.); }`;
export const typeFrag = /* glsl */ `${INKS} ${DOTS} ${SHOWN}
  uniform sampler2D tType; uniform vec4 uKey, uBox; varying vec2 vP, vUv;   // key: the letter of HELLO that is being said: x, y, how much
  void main() { if (vP.x < 34.) discard; vec4 t = texture2D(tType, vUv, -.7); if (uBox.x < 1. && abs(vP.x - uKey.x) < 12. && abs(vP.y - uKey.y) < 13.) t.rgb = mix(t.rgb, GOLD, uKey.z); t.a *= shown(vP) * (1. - smoothstep(.05, .5, uAway)); gl_FragColor = t; }`;

// ---------------------------------------------------------------- the Morse code. Every stroke is a line with round ends; it goes along its row and shrinks away where there is something to read
const STROKE = /* glsl */ `varying vec2 vL; varying float vHalf; varying float vHot; void main() { float d = length(vec2(max(abs(vL.x) - vHalf, 0.), vL.y)), w = fwidth(d) + 1e-4; float a = smoothstep(1. + w * .5, 1. - w * .5, d); if (a < .01) discard; gl_FragColor = vec4(mix(GOLD, PALE, vHot), a); }`;
const ROWS = /* glsl */ `uniform vec3 uSlant; uniform vec4 uIn, uOff[2]; uniform vec3 uMid; uniform float uAway, uShow, uSep;   // mid: the middle of the lines, their size
  float clear(vec2 p) { float r = min(min(p.x - uIn.x, uIn.z - p.x), min(p.y - uIn.y, uIn.w - p.y)); for (int i = 0; i < 2; i++) { vec4 o = uOff[i]; vec2 d = max(o.xy - p, p - o.zw); r = min(r, max(d.x, d.y)); } return r; }
  vec2 along(float s, float n) { return uMid.xy + uSlant.xy * s + vec2(-uSlant.y, uSlant.x) * n * uSlant.z; }`;
export const lineVert = /* glsl */ `${LIFT} ${ROWS}
  attribute vec4 stroke; uniform float uFlow, uSpan; varying vec2 vL; varying float vHalf, vHot;   // stroke: row, where it starts, its length, its own number
  void main() {
    float n = stroke.x, h = fract(sin(n * 12.99 + 4.1) * 4375.85), len = stroke.z * uMid.z, s = mod(stroke.y * uMid.z + uFlow * (.55 + .9 * h), uSpan) - uSpan * .5; vec2 a = along(s, n), b = along(s + len, n);
    float reach = (.27 + .22 * fract(h * 7.3)) * uSpan, on = smoothstep(0., 26., min(clear(a), clear(b))) * smoothstep(0., 60. * uMid.z, reach - max(-s, s + len)) * smoothstep(.0, .22, uShow * 1.5 - .35 * h - (s + uSpan * .5) / uSpan * .8) * (1. - smoothstep(.02 + .25 * h, .4 + .3 * h, uAway));
    float r = 3.9 * uMid.z * on; vHalf = len * .5 / max(r, .001); vHot = 0.; vL = vec2(position.x * (vHalf + 1.25), position.y * 1.25); vec2 p = (a + b) * .5 + uSlant.xy * vL.x * r + vec2(-uSlant.y, uSlant.x) * vL.y * r; gl_Position = place(p, uSep * 30.); if (on < .01) gl_Position = vec4(0., 0., 3., 1.);
  }`;
export const strokeFrag = `${INKS} ${STROKE}`;
// a letter that has just been written, on its way out.  shot: row, how far, how strong, how thick
export const shotVert = /* glsl */ `${LIFT} ${ROWS}
  attribute vec2 cap; attribute float slot; uniform vec4 uShot[10]; varying vec2 vL; varying float vHalf, vHot;   // cap: where in the letter, how long (negative: nothing)
  void main() { vec4 q = uShot[int(slot + .5)]; float len = max(cap.y, 0.) * uMid.z * 1.25, s = q.y + cap.x * uMid.z * 1.25; vec2 a = along(s, q.x), b = along(s + len, q.x); float on = q.z * smoothstep(0., 20., min(clear(a), clear(b))) * step(0., cap.y), r = q.w * uMid.z * on; vHalf = len * .5 / max(r, .001); vHot = .85;
    vL = vec2(position.x * (vHalf + 1.25), position.y * 1.25); vec2 p = (a + b) * .5 + uSlant.xy * vL.x * r + vec2(-uSlant.y, uSlant.x) * vL.y * r; gl_Position = place(p, uSep * 30.); if (on < .01) gl_Position = vec4(0., 0., 3., 1.); }`;
// the names of the four ways in Morse code, each one drawn through its gap.  thread: x0, x1, y, how much of it is there
export const threadVert = /* glsl */ `${LIFT} attribute vec3 bit; uniform vec4 uThread[4]; uniform float uDeep, uThin; varying vec2 vL; varying float vHalf, vHot;   // bit: which gap, where 0..1, how long 0..1
  void main() { vec4 t = uThread[int(bit.x + .5)]; float w = t.y - t.x, len = bit.z * w, x = t.x + bit.y * w, on = smoothstep(0., .12, t.w * 1.12 - bit.y), r = uThin * on; vHalf = len * .5 / max(r, .001); vHot = 0.; vL = vec2(position.x * (vHalf + 1.25), position.y * 1.25); gl_Position = place(vec2(x + len * .5 + vL.x * r, t.z + vL.y * r), uDeep); if (on < .01) gl_Position = vec4(0., 0., 3., 1.); }`;

// ---------------------------------------------------------------- the stone.  head: x, y of the drawing, size   slab: each of the five pieces: how far it has moved (x, y), how far it is turned   axis: what it turns about
const STONE = /* glsl */ `attribute float slab; uniform vec3 uHead; uniform vec3 uSlab[5]; uniform vec2 uAxis; varying vec2 vA; varying float vTurn;
  vec4 stone(vec3 p) { vec3 s = uSlab[int(slab + .5)]; float c = cos(s.z), n = sin(s.z), x = p.x - uAxis.x, z = p.z - uAxis.y; vTurn = s.z; return place(uHead.xy + s.xy + vec2(uAxis.x + x * c + z * n, p.y) * uHead.z, (uAxis.y + z * c - x * n) * uHead.z); }`;
export const stoneVert = /* glsl */ `${LIFT} ${STONE} varying float vSlab; void main() { vA = position.xy; vSlab = slab; gl_Position = stone(position); }`;
// slip: rows of the stone jump sideways.  jolt: at which height, how wide, how far, which pattern   plate: how far the gold and the royal plate are off
export const stoneFrag = /* glsl */ `${INKS} ${DOTS}
  uniform sampler2D tHead; uniform vec4 uJolt[7]; uniform float uPlate, uOpen, uCut[6]; varying vec2 vA; varying float vTurn, vSlab;
  float slip(float y) { float s = 0.; for (int i = 0; i < 7; i++) { vec4 j = uJolt[i]; if (abs(j.z) < .3) continue; float e = (y - j.x) / j.y; if (abs(e) > 2.4) continue; float a = floor(y / 23.), id = hash(vec2(a, j.w)) < .5 ? a * 7. : floor(y / 7.) + 500., h = hash(vec2(id, j.w + 3.)) * 2. - 1.; s += j.z * h * exp(-e * e); } return s; }
  vec2 ink(float x) { return texture2D(tHead, vec2(x, vA.y) / 1024.).rg; }
  void main() {
    float s = slip(vA.y); vec2 t = ink(vA.x - s), v = ink(vA.x - s * 1.5 + uPlate), g = ink(vA.x - s * 1.8 - uPlate); t.g = smoothstep(.3, .7, t.g); float a = max(t.g, max(v.g, g.g)); if (a < .03) discard;
    vec3 c = mix(ROYAL * (.22 + .78 * v.r), GOLD * (.22 + .78 * g.r), g.g), st = mix(SHADE, BONE, t.r); st *= 1. - .35 * abs(sin(vTurn));
    int k = int(vSlab + .5); float e = min(k == 0 ? 99. : vA.y - uCut[k], k == 4 ? 99. : uCut[k + 1] - vA.y); st = mix(st, GOLD, smoothstep(3.2, 1.6, e) * uOpen); gl_FragColor = vec4(mix(c, st, t.g), a * mix(1., clamp(e / (fwidth(vA.y) + 1e-4) + .2, 0., 1.), uOpen));
  }`;
export const backFrag = /* glsl */ `${INKS} ${DOTS} uniform sampler2D tHead; varying vec2 vA; void main() { vec2 t = texture2D(tHead, vA / 1024.).rg; if (t.g < .5) discard; gl_FragColor = vec4(mix(SHADE, BONE * .5, t.r * t.r), 1.); }`;
// the cuts: gold all through, with the marks of the saw, under a skin of marble.  in: 0 at the front .. 1 at the back, and how thick the stone is there
export const cutVert = /* glsl */ `${LIFT} ${STONE} attribute vec3 inner; varying vec3 vIn; void main() { vA = position.xz; vIn = inner; gl_Position = stone(position); }`;
export const cutFrag = /* glsl */ `${INKS} ${DOTS} uniform float uGap[4]; varying vec2 vA; varying float vTurn; varying vec3 vIn;
  void main() {
    float d = vIn.x * vIn.y, rim = min(d, (1. - vIn.x) * vIn.y), gap = uGap[int(vIn.z + .5)]; vec2 p = vec2(vA.x, -vA.y); float saw = .5 + .5 * sin(p.y * .52 + 1.4 * sin(p.x * .006 + vIn.z * 2.) + sin(p.x * .021) * .5), l = mix(.98, .34, smoothstep(.0, .95, vIn.x)) - .16 * saw - .10 * smoothstep(200., 420., abs(p.x - 520.)); l *= mix(.35, 1., smoothstep(0., .8, gap));
    float k = smoothstep(-.10, .10, l - dotAt(p * 1.9 + vIn.z * 77.)); vec3 c = mix(vec3(.27, .165, .03), mix(GOLD, PALE, .30 * smoothstep(.6, .0, vIn.x)), k); c = mix(mix(SHADE, BONE, step(.22, dotAt(p * 3.))), c, smoothstep(7., 9., rim)); gl_FragColor = vec4(c, clamp(rim / (fwidth(rim) + 1e-4) + .25, 0., 1.));
  }`;

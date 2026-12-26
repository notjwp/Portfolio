import { LIFT } from '../lib/stage.js';
import { LEAF } from '../lib/leaf.js';
const INKS = /* glsl */ `
  precision highp float;
  const vec3 DARK = vec3(.051, .047, .043), BONE = vec3(.9098, .8941, .851), BLUE = vec3(.557, .659, 1.), PLATE = vec3(.1686, .1686, .1647);
  const vec2 MOUTH = vec2(519., 421.);`;
const NOISE = /* glsl */ `
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
  // the engraving gives way to letters outwards from the middle mouth
  float front(vec2 p) { return uMelt * 860. - length(p - vec2(519., 421.)) - (noise(p * .045) - .5) * 90. * smoothstep(0., .1, uMelt); }`;
// wings beat from the helmet, the torn cloth sways
const BEND = /* glsl */ `
  uniform sampler2D tBend; uniform vec3 uBeat; uniform float uJaw;
  vec2 about(vec2 p, vec2 c, float a) { float s = sin(a), k = cos(a); p -= c; return c + vec2(k * p.x - s * p.y, s * p.x + k * p.y); }
  vec2 bend(vec2 p) {
    vec2 j = p - vec2(519., 423.); float jaw = uJaw * smoothstep(-2., 9., j.y) * exp(-j.x * j.x / 1500.) * exp(-max(j.y - 14., 0.) / 60.);
    vec3 w = texture2D(tBend, (p - vec2(120., 140.)) / vec2(820., 1025.)).rgb;
    p = about(p, vec2(462., 300.), -uBeat.x * w.r); p = about(p, vec2(585., 298.), uBeat.x * w.g);
    p.x += w.b * 9. * (sin(uBeat.y + p.y * .012 + p.x * .01) - sin(p.y * .012 + p.x * .01)) * uBeat.z; p.y += jaw * 7.; return p;
  }`;

export const flatVert = /* glsl */ `${LIFT}
  attribute float more; uniform float uSep; varying vec2 vP;
  void main() { vP = position.xy; gl_Position = place(vP, more * uSep); }`;
export const paperFrag = /* glsl */ `${INKS}
  uniform sampler2D tPaper, tType; uniform float uDim; varying vec2 vP; ${LEAF}
  void main() {
    vec3 c = leafText(leafAt(tPaper, vP), tType, vP, BONE, 1.); gl_FragColor = vec4(laid(c, tPaper, vP, DARK) * (1. - .55 * uDim), 1.);
  }`;
export const typeFrag = /* glsl */ `${INKS}
  uniform sampler2D tType; uniform float uDim, uRow, uPage, uSaid; varying vec2 vP;
  void main() {
    if (vP.x < 34.) discard;   // the text along the left edge belongs to the paper
    vec4 t = texture2D(tType, vP / vec2(1920., 1200.), -.7);
    if (vP.x > 1094.5 && vP.x < 1879.5 && vP.y > 1010. && vP.y < 1127.4) {
      // the letters write the question, then the search; the answer is marked like with a highlighter
      float row = floor((vP.y - 1012.) / 26.), at = vP.y > 1092.6 ? uPage * 830. - (vP.y - 1094.) * .5 : (uRow * 3.4 - row * .8) * 800.;
      t.a *= smoothstep(-1., 1., at - (vP.x - 1093.));
    } else if (vP.y > 1092.6 && vP.y < 1127.4 && vP.x > 1088.) { if (uPage < .999) t = abs(abs(vP.x - 1487.) - 394.) < 1. ? vec4(BONE, 1.) : vec4(0.); }
    else if (vP.y > 1128.5 && vP.y < 1159. && vP.x > 1096. && vP.x < 1878.) { float at = uSaid * 640. + 1100. - vP.x; t.a *= smoothstep(-1., 1., at); if (vP.x > 1100. && vP.x < 1720.) t.rgb = mix(t.rgb, BLUE, uSaid < .999 ? smoothstep(-90., 0., -at) : 0.); }
    t.a *= 1. - .93 * uDim; gl_FragColor = t;
  }`;
export const plateFrag = /* glsl */ `${INKS}
  uniform sampler2D tLibrary, tPaper; uniform float uPx, uDim, uGlow, uWake, uTime; varying vec2 vP; ${LEAF}
  void main() {
    vec2 u = (vP - vec2(1092., 292.)) / vec2(500., 400.), q = (u * vec2(1600., 1280.) - vec2(866., 182.)); float ink = texture2D(tLibrary, u).r, l = length(q);
    // the rays around the scroll he holds up: they shimmer, and turn blue once the question is in. From there it lights the shelves
    float rays = smoothstep(138., 126., l) * smoothstep(-8., 4., max(dot(q, vec2(.42, -.91)) + 18., l - 66.)); ink *= 1. - rays * .5 * uWake * (.5 + .5 * sin(l * .11 - uTime * 2.6));
    float ring = uGlow * 1700. - l, lit = max(rays * smoothstep(0., .08, uGlow), smoothstep(0., 60., ring) * smoothstep(420., 60., ring)) * step(.001, uGlow);
    vec2 e = min(vP - vec2(1092., 292.), vec2(1592., 692.) - vP); float d = min(e.x, e.y), w = max(uPx, .3) * .6;
    ink = max(ink, 1. - smoothstep(1.8 - w, 1.8 + w, d));
    gl_FragColor = vec4(mix(leafAt(tPaper, vP), mix(BONE, BLUE, lit), ink), smoothstep(-w, w, d) * (1. - .93 * uDim));
  }`;
export const haloFrag = /* glsl */ `${INKS}
  uniform sampler2D tHalo; uniform float uDim, uArrow, uWake; uniform vec3 uRay; varying vec2 vP;
  void main() {
    vec3 t = texture2D(tHalo, (vP - vec2(190., 52.)) / 660.).rgb; vec2 q = vP - vec2(520., 382.); float r = length(q);
    // the spoke to the script in use lights up
    float on = step(r, 256.) * step(60., r) * smoothstep(.06, .03, length(q / r - uRay.xy)) * uRay.z * uWake;
    vec3 c = mix(BONE, BLUE, on); float g = t.g * step(289.2 + 55. * (1. - uArrow), 1e4) * step(vP.y, 288. + 60. * uArrow);
    gl_FragColor = vec4(mix(c, BLUE, step(t.r, t.g)), max(t.r, g) * (1. - .93 * uDim));
  }`;
export const nodeVert = /* glsl */ `${LIFT}
  attribute vec3 more; uniform float uSep, uLit[7]; varying vec2 vP; varying vec3 vN; varying float vLit;
  void main() { vP = position.xy; vN = more; vLit = uLit[int(more.z + .5)]; gl_Position = place(vP, 14. * uSep); }`;
export const nodeFrag = /* glsl */ `${INKS}
  uniform sampler2D tHalo; uniform float uDim, uPx; varying vec2 vP; varying vec3 vN; varying float vLit;
  void main() {
    float d = length(vP - vN.xy), w = uPx * .6, disc = 1. - smoothstep(21.2 - w, 21.2 + w, d), ring = disc * smoothstep(18.8 - w, 18.8 + w, d);
    vec3 own = vN.z > 4.5 ? BLUE : BONE; float t = texture2D(tHalo, (vP - vec2(190., 52.)) / 660.).b;
    vec3 c = mix(PLATE, BLUE, vLit); c = mix(c, mix(own, BLUE, vLit), ring); c = mix(c, mix(own, DARK, vLit), t);
    gl_FragColor = vec4(c, disc * (1. - .93 * uDim));
  }`;

export const hermesVert = /* glsl */ `${LIFT} ${BEND}
  uniform float uSep; varying vec2 vP; void main() { vP = position.xy; gl_Position = place(bend(vP), 24. * uSep); }`;
export const hermesFrag = /* glsl */ `${INKS}
  uniform sampler2D tHermes, tPaper; uniform float uMelt, uGhost, uDim, uJaw; varying vec2 vP; ${NOISE} ${LEAF}
  void main() {
    vec3 t = texture2D(tHermes, (vP - vec2(120., 140.)) / vec2(820., 1025.)).rgb; if (t.g < .01) discard;
    vec3 bare = leafAt(tPaper, vP) * (1. - .55 * uDim); float f = front(vP), m = smoothstep(-2., 2., f), near = exp(-abs(f) * .07) * step(.001, uMelt) * step(uMelt, .999);
    vec3 was = mix(bare, mix(BONE, BLUE, near), t.r), now = mix(bare, BONE, t.b * .30);
    vec2 j = (vP - vec2(519., 424.5)) / vec2(17., .1 + 4.2 * uJaw); was = mix(was, DARK, uJaw * smoothstep(1.15, .75, length(j)));
    gl_FragColor = vec4(mix(mix(was, now, m), DARK, uDim * .86), t.g * mix(1., uGhost, m));
  }`;
export const wordsFrag = /* glsl */ `${INKS}
  uniform sampler2D tWords; uniform float uMelt, uPx, uDim; uniform vec2 uBar; varying vec2 vP; ${NOISE}
  void main() {
    // the marker slides from word to word along the tilt of the scroll
    float a = .0279253; vec2 q = vP - vec2(803.52 - (uBar.x - 742.73) * .0279, uBar.x); q = vec2(cos(a) * q.x + sin(a) * q.y, -sin(a) * q.x + cos(a) * q.y);
    float w = uPx * .6, bar = min(71. - abs(q.x), uBar.y - abs(q.y)); bar = smoothstep(-w, w, bar);
    float ink = texture2D(tWords, (vP - vec2(692., 600.)) / vec2(220., 300.)).r, k = 1. - smoothstep(-2., 2., front(vP));
    gl_FragColor = vec4(mix(BLUE, DARK, ink / max(max(ink, bar), 1e-4)), max(ink, bar) * k); if (ink > .001) gl_FragColor.rgb = mix(BLUE, DARK, bar > .01 ? ink : 1.); gl_FragColor.rgb = mix(gl_FragColor.rgb, DARK, uDim * .86);
  }`;

export const lensFrag = /* glsl */ `${INKS}
  uniform sampler2D tHermes; uniform vec4 uLens; uniform float uPx; varying vec2 vP;
  void main() {
    float d = length(vP - uLens.xy), w = uPx * .7, in_ = 1. - smoothstep(uLens.z - w, uLens.z + w, d); if (in_ < .004) discard;
    vec2 p = (uLens.xy + (vP - uLens.xy) / uLens.w - vec2(120., 140.)) / vec2(820., 1025.); float t = texture2D(tHermes, p).b * step(0., min(p.x, p.y)) * step(max(p.x, p.y), 1.);
    vec3 c = mix(vec3(.105, .104, .1), BONE, t * .22) * (1. - .35 * smoothstep(uLens.z * .72, uLens.z, d));
    c = mix(c, BONE, smoothstep(uLens.z - 2.6 - w, uLens.z - 2.6 + w, d) + .6 * smoothstep(w, 0., abs(d - uLens.z + 7.) - .5));
    gl_FragColor = vec4(c, in_);
  }`;

// ---- the letters. form: 0 Hermes, 1 to 4 the same word in four languages, 5 Hermes again
export const letterVert = /* glsl */ `${LIFT} ${BEND}
  attribute vec4 aHome, aAB, aCD; attribute vec2 aTag;
  uniform float uForm, uMelt, uSep, uTime; uniform vec4 uGaps, uLens, uTouch;
  varying vec2 vUv, vP; varying vec4 vC; varying float vClip; varying vec2 vCell; ${NOISE}
  const vec3 BONE = vec3(.9098, .8941, .851), BLUE = vec3(.557, .659, 1.);
  vec2 word(float k) { return (k < 1.5 ? aAB.xy : k < 2.5 ? aAB.zw : k < 3.5 ? aCD.xy : aCD.zw) / 16.; }
  // place, size, colour
  void form(float k, float seed, out vec3 p, out float size, out vec3 ink) {
    if (k < .5 || k > 4.5) { float tone = aHome.w / 4096.; p = vec3(bend(aHome.xy / 16.), 30. * uSep); size = aHome.z / 16. * (.84 + .62 * tone); ink = BONE * (.52 + .56 * tone); }
    else { vec2 w = word(k); p = vec3(w, 60. + 30. * seed + 7. * sin(w.x * .011 - uTime * 1.6)); size = 1.5 * (k < 1.5 ? uGaps.x : k < 2.5 ? uGaps.y : k < 3.5 ? uGaps.z : uGaps.w); ink = (k > 3.5 ? BLUE : BONE) * (.72 + .28 * seed); }
  }
  void main() {
    float seed = aTag.y / 32767., k = min(floor(uForm), 4.), f = clamp(uForm - k, 0., 1.); vec2 home = aHome.xy / 16.;
    float wait = k < .5 ? length(home - vec2(519., 421.)) / 860. : k < 3.5 ? word(k).x / 1920. : clamp((1165. - home.y) / 1025., 0., 1.);
    wait = mix(wait, seed, .35); float t = clamp(f * 1.8 - wait * .8, 0., 1.); t = t * t * t * (t * (t * 6. - 15.) + 10.);
    vec3 a, b, ia, ib; float sa, sb; form(k, seed, a, sa, ia); form(k + 1., seed, b, sb, ib);
    float arc = sin(3.14159 * t); vec2 d = b.xy - a.xy;
    vec3 p = mix(a, b, t); p.xy += vec2(-d.y, d.x) * arc * (seed - .5) * .34; p.z += arc * (40. + 170. * seed);
    float size = mix(sa, sb, t) + arc * 2.2, turn = arc * (seed - .5) * 5.; vec3 ink = mix(ia, ib, t); vClip = 0.;
    // letters give way to the cursor
    vec2 u = p.xy - uTouch.xy; float push = uTouch.z * exp(-dot(u, u) / (uTouch.w * uTouch.w)); p.xy += normalize(u + 1e-3) * push * 52.; p.z += push * 70.; turn += push * (seed - .5) * 3.;
    float show = 1.;
    if (t <= 0. && k < .5 || t >= 1. && k > 3.5) {
      float at = front(home); show = smoothstep(-1., 7., at); float pop = exp(-max(at, 0.) * .035) * step(uMelt, .999) * step(0., at); size *= 1. + pop * .8; ink = mix(ink, BLUE, pop);
      if (at < 0. && uLens.z > 2.) { vec2 l = p.xy - uLens.xy; if (dot(l, l) * uLens.w * uLens.w < (uLens.z + 40.) * (uLens.z + 40.)) { p.xy = uLens.xy + l * uLens.w; size *= uLens.w; vClip = 1.; show = 1.; } }
    }
    if (show <= 0. || size < .02) { gl_Position = vec4(2., 2., 2., 1.); return; }
    float c = cos(turn), s = sin(turn); vec2 q = vec2(c * position.x + s * position.y, -s * position.x + c * position.y) * size;
    vP = p.xy + q; vUv = position.xy + .5; vCell = vec2(mod(aTag.x, 8.), floor(aTag.x / 8. + .01)); vC = vec4(ink, show);
    gl_Position = place(vP, p.z);
  }`;
export const letterFrag = /* glsl */ `
  precision highp float; uniform sampler2D tAtlas; uniform vec4 uLens; varying vec2 vUv, vP, vCell; varying vec4 vC; varying float vClip;
  void main() {
    if (vClip > .5 && length(vP - uLens.xy) > uLens.z - 4.) discard;
    vec2 uv = (vCell + clamp(vUv, .02, .98)) / 8.; float a = texture2DGradEXT(tAtlas, uv, dFdx(vUv) / 8. * .7, dFdy(vUv) / 8. * .7).r;
    a = smoothstep(.12, .78, a) * vC.a; if (a < .01) discard; gl_FragColor = vec4(vC.rgb, a);
  }`;

// a few letters always leaving the two outer mouths
export const breathVert = /* glsl */ `${LIFT}
  attribute vec4 aBreath; uniform float uWake, uSep, uTime; varying vec2 vUv, vP, vCell; varying vec4 vC; varying float vClip;
  void main() {
    float t = fract(aBreath.y + uTime * .045), way = aBreath.x, e = 1. - pow(1. - t, 1.7), w = sin(t * 9. + aBreath.z * 6.28);
    vec2 p = vec2(way < 0. ? 398. : 641., 423.) + vec2(way * (6. + 104. * e), -10. * e - 60. * t * t + (aBreath.z - .5) * 70. * e + w * 5.);
    float size = (3. + 11. * e) * smoothstep(0., .06, t), r = w * .3 + (aBreath.z - .5) * t * 2.; vec2 q = vec2(cos(r) * position.x + sin(r) * position.y, -sin(r) * position.x + cos(r) * position.y) * size;
    vUv = position.xy + .5; vP = p + q; vCell = vec2(mod(aBreath.w, 8.), floor(aBreath.w / 8. + .01)); vClip = 0.; vC = vec4(vCell.y == 3. ? vec3(.557, .659, 1.) : vec3(.9098, .8941, .851), uWake * smoothstep(0., .1, t) * smoothstep(1., .62, t));
    gl_Position = uWake < .01 ? vec4(2., 2., 2., 1.) : place(vP, 30. * uSep);
  }`;

// ---- woodcut shading: the darker it gets, the thicker the lines, and plain grey where lines would be too fine to see
const CUT = /* glsl */ `
  const vec3 LIGHT = vec3(-.42, .52, .74);
  float cut(float along, float shade) { float w = fwidth(along), f = abs(fract(along) - .5) * 2., l = smoothstep(shade - w * 2., shade + w * 2. + .001, 1. - f); return mix(1. - l, shade, smoothstep(.3, .7, w)) * smoothstep(0., .07, shade); }`;

// ---- the question on its ribbon: typed letters on the front, Hindi on the back. It turns over where A becomes अ
export const sayVert = /* glsl */ `
  uniform vec3 uHome; uniform sampler2D tPath; uniform vec4 uSay; uniform float uTime, uGate;   // say: how far the front end is, length, height, length of the path
  varying vec2 vUv; varying vec3 vN, vW; varying float vEnd;
  vec3 at(float d) { float f = clamp(d / uSay.w, 0., 1.) * 511.; int i = int(min(f, 510.)); return mix(texelFetch(tPath, ivec2(i, 0), 0).xyz, texelFetch(tPath, ivec2(i + 1, 0), 0).xyz, f - float(i)); }
  vec3 lift(vec3 p) { vec2 q = mix(p.xy, uHome.xy, p.z / uHome.z); return vec3(q.x - 960., 600. - q.y, p.z); }
  void main() {
    float u = position.x, d = uSay.x - (1. - u) * uSay.y; vec3 a = lift(at(d - 5.)), b = lift(at(d + 5.)), p = lift(at(d)), t = b - a; t = length(t) > .01 ? normalize(t) : vec3(1., 0., 0.);
    vec3 up = cross(vec3(0., 0., 1.), t); up = length(up) > .05 ? normalize(up) : vec3(0., 1., 0.); vec3 out_ = normalize(cross(t, up));
    float turn = 3.14159 * smoothstep(-75., 75., d - uGate) + .34 * sin(d * .013 - uTime * .9) * smoothstep(40., 200., d);
    vec3 w = up * cos(turn) + out_ * sin(turn), n = normalize(cross(t, w));
    float size = uSay.z * smoothstep(0., 170., d) * (1. - smoothstep(uSay.w - 130., uSay.w - 8., d)); vec3 q = p + w * position.y * size;
    vUv = vec2(u, position.y); vN = n; vW = q; vEnd = d < 1. || d > uSay.w - 6. ? 0. : 1.; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.);
  }`;
export const sayFrag = /* glsl */ `${INKS} ${CUT}
  uniform sampler2D tSay; uniform vec4 uSay; varying vec2 vUv; varying vec3 vN, vW; varying float vEnd;
  void main() {
    if (vEnd < .5) discard; vec3 n = normalize(vN), eye = normalize(cameraPosition - vW); bool back = dot(n, eye) < 0.; if (back) n = -n;
    float x = vUv.x * uSay.y, y = vUv.y * uSay.z, w = max(fwidth(y), fwidth(x)) * .7, v = back ? .5 + vUv.y : .5 - vUv.y;
    // swallowtail ends
    float off = min(uSay.z * .5 - abs(y), min(x, uSay.y - x) - max(0., 17. - abs(y) * .62)); float a = smoothstep(-w, w, off); if (a < .02) discard;
    float ink = texture2D(tSay, vec2(vUv.x, (back ? .5 : 0.) + .5 * clamp(v, .01, .99))).r;
    float line = smoothstep(w, -w, abs(off - 4.2) - .7), shade = clamp((.7 - max(dot(n, normalize(LIGHT)), 0.)) * 1.3, 0., .86);
    vec3 c = back ? BLUE : BONE; float dark = max(max(ink, line), cut(y * .3 + .25, shade)); gl_FragColor = vec4(mix(c * (1. - .25 * shade), DARK, dark), a);
  }`;

// ---- scrolls. A sheet that opens from the line `mid`: what is not open yet is wound up at both ends
const ROLL = /* glsl */ `
  void roll(vec2 uv, float w, float open, float mid, float thin, out vec3 p, out vec3 n) {
    float s = (uv.y - mid) * 1.25 * w, side = s < 0. ? -1. : 1., h = open * (side < 0. ? mid : 1. - mid) * 1.25 * w, a = abs(s) - h, r = w * mix(thin, .05, smoothstep(0., .3, open)); p = vec3((uv.x - .5) * w, -s, 0.); n = vec3(0., 0., 1.);
    if (a > 0.) { float t = a / r, k = r * (1. - .018 * t); p.y = -side * (h + k * sin(t)); p.z = r - k * cos(t); n = vec3(0., side * sin(t), cos(t)); }
    else { float b = sin(uv.y * 5. + w) * .014 * w; p.z += b * open; n = normalize(vec3(.0, .07 * cos(uv.y * 5. + w), 1.)); }
  }
  mat3 spin(vec3 a) { vec3 s = sin(a), c = cos(a); return mat3(c.z, s.z, 0., -s.z, c.z, 0., 0., 0., 1.) * mat3(c.y, 0., -s.y, 0., 1., 0., s.y, 0., c.y) * mat3(1., 0., 0., 0., c.x, s.x, 0., -s.x, c.x); }`;
export const pageVert = /* glsl */ `${ROLL}
  attribute vec4 aShelf, aSlot;   // shelf: x, y, when it leaves, its own number    slot: x, y on the wall, which page, place among the best (or -1)
  uniform float uTime, uRush, uWall, uDrop, uPick, uGone, uFront; uniform vec4 uTouch; uniform vec3 uMid; uniform vec2 uRow5;
  varying vec2 vUv; varying vec3 vN, vW; varying vec4 vLit; varying float vKind;
  void main() {
    float seed = aShelf.w, z = (uRush * 1.42 - aShelf.z) * 3300.; if (z <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
    // out of the shelves and past us
    float zc = min(z, 1750.), g = smoothstep(0., 420., z), sw = zc * .00042; vec2 o = aShelf.xy * (1. + zc * .00085); o = vec2(cos(sw) * o.x - sin(sw) * o.y, sin(sw) * o.x + cos(sw) * o.y);
    vec3 p = vec3(o, zc), a = vec3(sin(seed * 40. + z * .0036) * .75, cos(seed * 70. + z * .003) * .8, (seed - .5) * 1.5 + z * .0005); float w = mix(9., 60., g), open = smoothstep(170., 900., z + seed * 260.);
    // each to its place on a curved wall
    float d = length(aSlot.xy), t = clamp(uWall * 1.8 - .8 * (.6 * d / 1200. + .4 * seed), 0., 1.); t = t * t * (3. - 2. * t);
    vec3 home = vec3(aSlot.xy, 190. + aSlot.x * aSlot.x * .00022 + 5. * sin(uTime * .8 + seed * 6.28)); float yaw = -aSlot.x * .00044;
    p = mix(p, home, t); a = mix(a, vec3(0., yaw, (seed - .5) * .05), t); w = mix(w, 70., t); open = mix(open, 1., t);
    // the cursor lifts the pages it passes over
    vec2 m = p.xy - uTouch.xy; float push = uTouch.z * exp(-dot(m, m) / 14000.) * t * (1. - uDrop); p.z += push * 90.; a.x += push * m.y * -.006; a.y += push * m.x * .006;
    // the search goes over them: most close and fall, a few stay
    float past = uFront - d, flash = exp(-past * past / 9000.) * step(.001, uFront), seen = smoothstep(0., 150., past) * step(.001, uFront), best = step(0., aSlot.w);
    float f = clamp(uDrop * 2. - (d / 1250. * .7 + seed * .3), 0., 1.) * (1. - best); open *= 1. - smoothstep(0., .42, f); p.y -= f * f * 1500.; p.z -= f * 120.; a += f * vec3(1.6, seed - .5, (seed - .5) * 3.);
    float k = best * smoothstep(0., 1., uPick); p = mix(p, vec3((aSlot.w - 2.) * uRow5.x, 0., uRow5.y + 30. * abs(aSlot.w - 2.)), k); a.y = mix(a.y, -(aSlot.w - 2.) * .16, k); w = mix(w, uRow5.x * .84, k); p.z += flash * 26.;
    float e = best * clamp(uGone * 1.5 - .125 * abs(aSlot.w * 1.7 - 3.), 0., 1.); open *= 1. - smoothstep(0., .45, e); p.y -= e * e * 1100.; a.z += e * (seed - .5) * 2.;
    vec3 q, n; roll(uv, w, open, .5, .065, q, n); mat3 R = spin(a); q = R * q + p + uMid; vN = R * n; vW = q; vUv = uv; vKind = aSlot.z;
    vLit = vec4(mix(1., mix(.8, mix(.5, 1., best), seen), t), flash, best * seen, w); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.);
  }`;
const PAPER = /* glsl */ `
  vec4 page(vec3 t, bool back, vec3 n, float w, vec2 uv, float px) {   // t: ink, paper, marked line
    float shade = clamp((.7 - max(dot(n, normalize(LIGHT)), 0.)) * 1.3, 0., .9), ink = back ? 0. : t.r;
    vec3 c = mix(BONE, BLUE, back ? 0. : t.b); return vec4(mix(c * (1. - .3 * shade), DARK, max(ink, cut(uv.y * (w > 200. ? 210. : 100.), shade))), t.g);
  }`;
export const pageFrag = /* glsl */ `${INKS} ${CUT} ${PAPER}
  uniform sampler2D tPages; varying vec2 vUv; varying vec3 vN, vW; varying vec4 vLit; varying float vKind;
  void main() {
    vec3 n = normalize(vN); bool back = dot(n, cameraPosition - vW) < 0.; if (back) n = -n;
    float kind = floor(vKind + .5); vec2 cell = vec2(mod(kind, 4.), floor(kind / 4. + .01)); vec3 t = texture2DGradEXT(tPages, (cell + clamp(vUv, .004, .996)) / vec2(4., 2.), dFdx(vUv) / vec2(4., 2.), dFdy(vUv) / vec2(4., 2.)).rgb; if (t.g < .4) discard;
    vec4 c = page(vec3(t.rg, 0.), back, n, vLit.w, vUv, 1.); c.rgb = mix(DARK, c.rgb, vLit.x);
    vec2 e = min(vUv, 1. - vUv) * vec2(1., 1.25); float rim = 1. - smoothstep(.03, .06, min(e.x, e.y)); c.rgb = mix(c.rgb, BLUE, max(vLit.y * .8, vLit.z * rim)); c.a = 1.; gl_FragColor = c;
  }`;
export const leafVert = /* glsl */ `${ROLL}
  uniform vec4 uAt, uLie; uniform float uMark; varying vec2 vUv; varying vec3 vN, vW;   // at: x, y, height, width   lie: three turns, how far open
  void main() { vec3 q, n; roll(uv, uAt.w, uLie.w, uMark, uAt.w > 700. ? .02 : .046, q, n); mat3 R = spin(uLie.xyz); q = R * q + vec3(uAt.x - 960., 600. - uAt.y, uAt.z); vN = R * n; vW = q; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }`;
export const leafFrag = /* glsl */ `${INKS} ${CUT} ${PAPER}
  uniform sampler2D tLeaf; uniform vec4 uAt; uniform float uInk, uFade, uMark, uRim, uLow; varying vec2 vUv; varying vec3 vN, vW;
  float dust(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float grain(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(dust(i), dust(i + vec2(1, 0)), f.x), mix(dust(i + vec2(0, 1)), dust(i + 1.), f.x), f.y); }
  void main() {
    vec3 n = normalize(vN); bool back = dot(n, cameraPosition - vW) < 0.; if (back) n = -n; vec3 t = texture2D(tLeaf, vUv).rgb; if (t.g < .03) discard;
    // the line is marked from left to right
    t.b *= smoothstep(-.004, .004, uInk * 1.02 - vUv.x - (vUv.y - uMark) * .3); vec4 c = page(t, back, n, uAt.w, vUv, 1.); c.rgb = mix(DARK, c.rgb, uLow);
    vec2 e = min(vUv, 1. - vUv) * vec2(1., 1.25); c.rgb = mix(c.rgb, BLUE, uRim * (1. - smoothstep(.03, .06, min(e.x, e.y))));
    // once it is shut the paper crumbles, and only the line is left
    if (uFade > 0. && abs(vUv.y - uMark) > .0178) { vec2 g = vW.xy * .16; float crumb = grain(g) * .5 + grain(g * 2.7) * .3 + grain(g * 7.) * .2 + (vUv.x - .5) * .5; if (crumb < uFade * 1.5 - .25) discard; }
    gl_FragColor = c;
  }`;

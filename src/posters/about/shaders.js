import { LIFT } from '../lib/stage.js';
import { LEAF } from '../lib/leaf.js';
export const NEAR = 430, RING = -300;   // how far the fingertips come out of the page, and how far behind it the ring is
const INKS = /* glsl */ `
  precision highp float;
  const vec3 DARK = vec3(.051, .047, .043), BONE = vec3(.9098, .8941, .851), GOLD = vec3(.9412, .7255, .2275), PLATE = vec3(.1686, .1686, .1647);
  const vec2 SHEET = vec2(1920., 1200.);`;
const NOISE = /* glsl */ `
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }`;

// a number from 0 to 1 for every spot of ink, all equally likely: whatever is brighter than it gets a dot. The same coarse grain as the print
const DOTS = /* glsl */ `uniform sampler2D tGrain; float dotAt(vec2 p) { return smoothstep(-1.9, 1.9, (texture2D(tGrain, p / 742.).r - .5) / .17); }`;
// what has been drawn or printed so far. Name: how far the name has run out from its middle, how much of its ink is there   ink: all the rest
const PRINT = /* glsl */ `uniform vec3 uInk; float soak(vec2 p) { return .62 * noise(p * .0085 + 4.) + .20 * noise(p * .045) + .18 * noise(p * .4); }
  float inked(vec2 p, float much) { return smoothstep(0., .09, much * 1.10 - soak(p)); } float fresh(vec2 p, float much) { return step(.001, much) * step(much, .999) * smoothstep(.34, .02, much * 1.10 - soak(p)); }`;

// ---------------------------------------------------------------- the two arms. In the measure of their drawings (1536 x 624 each), laid on the page by the tip of the finger
// hand: x, y of the fingertip, height, how far the arm is turned   bend: Adam's finger, the other finger, how the other fingers hang
const HANDS = /* glsl */ `
  #ifndef LEAF_SIZE
  #define LEAF_SIZE
  uniform vec4 uLeaf;
  #endif
  vec2 ends() { return vec2(uLeaf.x + 52. - 35. * smoothstep(0., 60., -uLeaf.x), uLeaf.z - 22. + 7. * smoothstep(0., 60., -uLeaf.x)); }   // where the arms stop: at the frame of the page
  const vec2 AL = vec2(1470., 290.), AR = vec2(48., 278.), SPOT = vec2(960., 570.); const float SIZE = .74, SPLIT = 972.;
  uniform vec4 uHandL, uHandR;
  // the drawings end at the elbow. In a wide window the last part of the arm is drawn out, just as far as the sheet goes.  v: from the fingertip, to the left or to the right
  const float SOFT = 760.; float more_(bool right) { return max(0., right ? (uLeaf.z + 40. - 2085.) / SIZE : (-112. - uLeaf.x) / SIZE); }
  float longer(float x, bool right) { float all = right ? 1488. : 1470., u = max(0., 1. - (all - abs(x)) / SOFT); return x + sign(x) * more_(right) * u * u; }
  float shorter(float x, bool right) { float all = right ? 1488. : 1470., e = more_(right), d = SOFT - (all - abs(x)); if (d <= 0.) return x; float u = 2. * d / (SOFT + sqrt(SOFT * SOFT + 4. * e * d)); return sign(x) * (all - SOFT + SOFT * u); }
  vec2 turn(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(v.x * c - v.y * s, v.x * s + v.y * c); }
  float arch(float x) { x = abs(x); return 46. * smoothstep(0., 440., x) * (1. - .45 * smoothstep(650., 1200., x)); }`;
// what is above the page throws a shadow on it, away from the light at the upper left
const CAST = /* glsl */ `${HANDS}
  uniform sampler2D tHands; uniform vec4 uCoin[4]; uniform float uCast;
  float armShadow(vec2 p, vec4 h, vec2 tip, float side) {
    vec2 q = p - h.xy; float x = abs(q.x) / SIZE, up = 16. + max(h.z, 0.) * (1. - .7 * clamp(x / 1100., 0., 1.)) + arch(x) + 34. * smoothstep(100., 600., x); q = turn(q - vec2(.30, .44) * up, -h.w) / SIZE; q.x = shorter(q.x, side > .5); q += tip; vec2 end_ = ends();
    if (q.x < 0. || q.x > 1536. || q.y < 0. || q.y > 624.) return 0.; return textureLod(tHands, vec2(q.x, q.y + side * 624.) / vec2(1536., 1248.), 2.6 + clamp(up / 30., 0., 3.)).g * smoothstep(0., 40., min(p.x - end_.x, end_.y - p.x));
  }
  float coinShadow(vec2 p) { float s = 0.; for (int i = 0; i < 4; i++) { vec4 b = uCoin[i]; float up = b.z + 6., k = 5. + up * .22; s = max(s, smoothstep(k, -k, length((p - b.xy - vec2(.30, .44) * up) / vec2(1., mix(1., .55, abs(sin(b.w))))) - 38.) * step(-1e3, b.z)); } return s; }
  float shadeAt(vec2 p) { return max(max(armShadow(p, uHandL, AL, 0.), armShadow(p, uHandR, AR, 1.)) * uCast, coinShadow(p)); }`;
// solid things stand on the page for real, and from the front they look exactly as they are printed
const STAND = /* glsl */ `
  const vec3 EYE = vec3(960., 600., 2239.2);
  vec2 flat_(vec2 p, float z) { return EYE.xy + (p - EYE.xy) * EYE.z / (EYE.z - z); }
  vec4 stand(vec2 p, float z) { return projectionMatrix * viewMatrix * vec4(p.x - 960., 600. - p.y, z, 1.); }`;
const WAVE = /* glsl */ `uniform vec2 uWave; float wave(vec2 p) { float d = uWave.x - length(p - vec2(960., 570.)); return uWave.y * smoothstep(0., 7., d) * exp(-max(d, 0.) / 110.); }`;


// ---------------------------------------------------------------- the flat poster
export const flatVert = /* glsl */ `${LIFT}
  varying vec2 vP; void main() { vP = position.xy; gl_Position = place(vP, 0.); }`;
export const paperFrag = /* glsl */ `${INKS} ${NOISE} ${CAST} ${WAVE} ${DOTS}
  uniform sampler2D tPaper, tType; uniform float uSheet; varying vec2 vP; ${LEAF}   // sheet: how much of the paper can be seen yet. It spreads out from the gap, grain by grain
  void main() {
    vec3 c = laid(leafText(leafAt(tPaper, vP), tType, vP, BONE, 1.), tPaper, vP, DARK);
    c *= 1. - .76 * shadeAt(vP); float r = length(vP - SPOT), front = smoothstep(9., 2., abs(uWave.x - r)) * step(.42, noise(vP * .22) * .6 + noise(vP * .9) * .4); c = mix(c, GOLD, max(front * uWave.y, wave(vP) * .16));
    float there = 1.; if (uSheet < 1.) there = smoothstep(-.05, .05, uSheet * 1.7 - .06 - r / (1130. - uLeaf.x) - .5 * dotAt(vP * 1.2) - .12 * noise(vP * .006)); gl_FragColor = vec4(mix(DARK, c, there), 1.);
  }`;
export const penVert = /* glsl */ `${LIFT}
  attribute vec3 side; attribute vec4 info; attribute float strong; uniform float uPx; varying vec3 vL; varying vec2 vS; varying vec2 vWhen;
  void main() { float w = max(.62, uPx * .62) + uPx * .6; vL = vec3(info.x, info.y, side.z * w); vS = vec2(strong, w); vWhen = info.zw; gl_Position = place(position.xy + side.xy * w, 0.); }`;
export const penFrag = /* glsl */ `${INKS}
  uniform vec2 uPen; uniform float uPx; varying vec3 vL; varying vec2 vS; varying vec2 vWhen;   // pen: seconds since the start, how strong
  void main() {
    float k = clamp((uPen.x - vWhen.x) / vWhen.y, 0., 1.), far = vL.y * (1. - pow(1. - k, 2.6)), d = far - vL.x; if (d < 0.) discard; float a = smoothstep(vS.y, vS.y - uPx * 1.1, abs(vL.z)), hot = exp(-d / 60.) * step(k, .9999);
    gl_FragColor = vec4(mix(BONE, GOLD, hot), a * max(uPen.y * .34 * vS.x, hot * .95 * step(.001, uPen.y)));
  }`;
export const typeVert = /* glsl */ `${LIFT}
  attribute vec2 to, kind; uniform float uTall; varying vec2 vP, vK;
  void main() { vP = position.xy; vK = vec2(kind.x, kind.y > .5 ? smoothstep(.45, 0., uTall) : smoothstep(.12, .42, abs(uTall - .5)));   // on the way from one place to the other it is not there
     gl_Position = place(mix(vP, to, uTall), 0.); }`;
export const typeFrag = /* glsl */ `${INKS} ${NOISE} ${PRINT} ${WAVE}
  uniform sampler2D tType; uniform vec4 uRow; varying vec2 vP, vK;   // row: y, how far across it is lit
  void main() {
    if (vP.x < 34.) discard; vec4 t = texture2D(tType, vP / SHEET, -.7); t.a *= vK.y; bool name = vP.y < 246. && vP.x > 56.;
    if (abs(vP.y - uRow.x) < 18.5) t.rgb = mix(t.rgb, GOLD, smoothstep(1., -1., vP.x - 83. - uRow.y * 803.) * step(.004, uRow.y) * step(77., vP.x) * step(vP.x, 891.));
    if (name) { float far = uInk.x * 965. - 32. - abs(vP.x - 960.) - (vP.y - 130.) * .22; t.a *= smoothstep(-1., 1., far) * inked(vP, uInk.y); t.rgb = mix(t.rgb, GOLD, max(exp(-max(far, 0.) / 90.) * step(uInk.x, .999), fresh(vP, uInk.y))); }
    else { t.a *= inked(vP, uInk.z); t.rgb = mix(t.rgb, GOLD, fresh(vP, uInk.z) * step(vP.y, 1087.)); }
    t.rgb = mix(t.rgb, GOLD, wave(vP)); gl_FragColor = t;
  }`;
export const haloFrag = /* glsl */ `${INKS} ${CAST} ${WAVE}
  uniform sampler2D tHalo; uniform vec3 uRay; uniform float uRing; varying vec2 vP;   // ring: how much of it has been drawn
  void main() {
    float t = texture2D(tHalo, (vP - vec2(630., 242.)) / 660.).r; vec2 q = vP - vec2(960., 572.); float r = length(q), off = acos(clamp(dot(q / r, uRay.xy), -1., 1.));   // the ring shows where the work in hand is
    float on = uRay.z * step(262., r) * smoothstep(.24, .22, off), bar = on * step(abs(r - 285.), 2.6), far = uRing * 3.2 - abs(atan(q.x, -q.y)), hot = exp(-max(far, 0.) * 5.) * step(uRing, .999);
    gl_FragColor = vec4(mix(BONE, GOLD, max(max(on, hot), wave(vP))), max(t, bar) * smoothstep(0., .01, far) * (1. - .72 * shadeAt(vP)));
  }`;
// under the two fingertips: a line down to the name of the work that is pointed at, nothing if there is none. Word: the one that leaves, the one that comes, how far they have moved, how much of it is there
export const wordFrag = /* glsl */ `${INKS} ${CAST}
  uniform sampler2D tWords; uniform vec4 uWord; varying vec2 vP;
  void main() {
    float y = (vP.y - 712.) / 100., g = y + uWord.z, row = g < 1. ? uWord.x : uWord.y, t = y < 0. || y > 1. ? 0. : texture2D(tWords, vec2((vP.x - 780.) / 360., (row + clamp(fract(g), .01, .99)) / 5.), -.6).r; t *= smoothstep(0., .10, y) * smoothstep(1., .90, y);
    float line = smoothstep(1.3, .5, abs(vP.x - 960.)) * smoothstep(606., 612., vP.y) * smoothstep(708., 702., vP.y) * mix(step(uWord.x, 3.5), step(uWord.y, 3.5), uWord.z); gl_FragColor = vec4(mix(BONE, GOLD, line), max(t, line) * uWord.w * (1. - .7 * shadeAt(vP)));
  }`;


// ---------------------------------------------------------------- engraving. White lines that follow the surface, thicker where it is brighter,
// and always about as far apart on the screen: as you come closer, new lines grow between the old ones
const ENGRAVE = /* glsl */ `
  uniform sampler2D tGrain; uniform float uLine;
  float engrave(float t, vec2 h) {
    float w = fwidth(h.x) + 1e-5, l = clamp(log2(1. / (w * uLine)), -8., 8.), o = floor(l), f = l - o, k = exp2(o), a = h.x * k;
    float g = mix(texture2D(tGrain, vec2(a * 3.1, h.y * k * .5) / 60.).r, texture2D(tGrain, vec2(a * 6.2, h.y * k) / 60.).r, f); t = clamp(t + (g - .5) * .55 * smoothstep(0., .12, t) * smoothstep(1.05, .8, t), 0., 1.);
    float r = fract(a), d0 = .5 - abs(r - .5), d1 = abs(r - .5), e = min(w * k * .7, .5), h0 = t * mix(.5, .25, f), h1 = t * .25 * f;
    return clamp(smoothstep(h0 + e, h0 - e, d0) * smoothstep(0., .06, t) + smoothstep(h1 + e, h1 - e, d1) * smoothstep(0., .03, h1), 0., 1.);
  }`;


// ---------------------------------------------------------------- the coins on the ring, and the two arms
export const coinVert = /* glsl */ `${STAND}
  attribute vec2 kind; uniform vec4 uCoin[4]; varying vec3 vL, vN; varying float vI;   // coin: x, y, height, how far it has turned over
  void main() {
    int i = int(kind.x + .5); vec4 b = uCoin[i]; vL = position; vI = kind.x; float c = cos(b.w), s = sin(b.w); vec3 p = position, n = normal; p.yz = vec2(p.y * c - p.z * s, p.y * s + p.z * c); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); vN = n;
    gl_Position = stand(vec2(b.x + p.x, b.y - p.y), b.z + 6. + p.z);
  }`;
export const coinFrag = /* glsl */ `${INKS} ${NOISE} ${ENGRAVE} ${WAVE} 
  uniform sampler2D tMarks; uniform float uPx; varying vec3 vL, vN; varying float vI;
  void main() {
    vec3 n = normalize(vN); float d = max(dot(n, normalize(vec3(-.45, .5, .74))), 0.), w = uPx * .7 + .1, au = step(vL.z, 0.);
    if (abs(vL.z) > 5.4) {   // one side is dark, the other is gold
      vec2 q = vec2(vL.x, vL.z > 0. ? -vL.y : vL.y); float r = length(q), edge = smoothstep(40.6, 40.6 - max(fwidth(r), .2) * 1.6, r); if (edge < .02) discard; float ink = texture2D(tMarks, vec2((floor(vI + .5) + .5 + q.x / 76.) / 5., .5 + q.y / 76.), -.5).r * step(abs(q.x), 37.);
      float line = max(smoothstep(2.4 + w, 2.4 - w, abs(r - 38.)), smoothstep(.8 + w, .8 - w, abs(r - 32.5)) * .85), worn = step(noise(q * .5 + vI * 9.) * .6 + noise(q * 1.7) * .4, .80), notch = step(.5, fract(atan(q.y, q.x) * 9.5493)) * step(33.4, r) * step(r, 35.6) * .6;
      vec3 c = mix(PLATE * .55, GOLD, au); c = mix(c, mix(BONE, vec3(1., .88, .56), au), max(line, notch) * mix(1., .75, au)); c = mix(c, mix(BONE, DARK, au), ink * worn); gl_FragColor = vec4(c * clamp(.80 + .24 * d, 0., 1.04), edge); return;
    }
    gl_FragColor = vec4(mix(vec3(.045, .042, .040), mix(BONE, GOLD, au), engrave(.12 + .75 * d, vec2(vL.z, atan(vL.y, vL.x) * 40.))), 1.);
  }`;
const POSE = /* glsl */ `
  uniform sampler2D tRelief; uniform vec3 uBend;
  // the pointing finger of each hand turns in its knuckle, the fingers that hang down swing a little
  vec2 pose(vec2 q, bool right) {
    if (right) { float w = smoothstep(338., 205., q.x) * smoothstep(14., -14., q.y - 334.); vec2 k = vec2(326., 262.); q = k + turn(q - k, uBend.y * w); q.x -= uBend.z * smoothstep(430., 600., q.y) * step(q.x, 575.) * 13.; return q; }
    float w = smoothstep(1200., 1330., q.x) * smoothstep(14., -14., q.y - 238. - (q.x - 1215.) * .396); vec2 k = vec2(1222., 196.); vec2 o = q; q = k + turn(q - k, uBend.x * w); q.x += uBend.z * smoothstep(270., 470., o.y) * step(1010., o.x) * (1. - w) * 11.; return q;
  }`;

const ARM = /* glsl */ `
  // a spot of the drawing, up on the page: x, y, height
  vec3 armAt(vec2 q, bool right, out vec2 v, out float up) {
    up = textureLod(tRelief, vec2(q.x, q.y + (right ? 624. : 0.)) / vec2(1536., 1248.), 0.).r * 144. * SIZE; vec4 h = right ? uHandR : uHandL; v = pose(q, right) - (right ? AR : AL); v.x = longer(v.x, right);
    float s = clamp(abs(v.x) / 1100., 0., 1.); return vec3(h.xy + turn(v, h.w) * SIZE, 6. + h.z * (1. - .75 * s) + arch(v.x) + up * .9);
  }`;
export const handVert = /* glsl */ `${STAND} ${HANDS} ${POSE} ${ARM}
  uniform vec2 uSwing; varying vec2 vUv, vA, vV; varying float vSide, vUp, vEnd;   // end: what part of the page is right behind it, so both arms stop at the frame of the page from wherever you look
  void main() { vec2 end_ = ends(), q = position.xy; bool right = position.z > .5; vSide = position.z; vUv = vec2(q.x, q.y + (right ? 624. : 0.)) / vec2(1536., 1248.); vec3 a = armAt(q, right, vV, vUp); vA = a.xy; vec2 e = flat_(a.xy, a.z); gl_Position = stand(a.xy, a.z);
    // the arms come out of the edge of the page towards you, and the fingertips are nearest
    gl_Position.xy += uSwing * (${NEAR}. + .7 * vUp) * smoothstep(end_.x, 660., e.x) * smoothstep(end_.y, 1270., e.x);
    vec4 l = stand(vec2(end_.x, e.y), 0.), r = stand(vec2(end_.y, e.y), 0.); float x = gl_Position.x / gl_Position.w, x0 = l.x / l.w; vEnd = mix(end_.x, end_.y, (x - x0) / (r.x / r.w - x0)); }`;
// First only the outline and the lines an engraver would lay round an arm, then the ink. Drawn: how far the lines have come from the shoulder, how far the ink has   bare: how far from the gap the ink has gone again   grow: how much of the ink has come back
export const handFrag = /* glsl */ `${INKS} ${NOISE} ${WAVE} ${DOTS}
  uniform sampler2D tHands; uniform vec4 uDrawn, uLeaf; varying vec2 vUv, vA, vV; varying float vSide, vUp, vEnd;
  void main() {
    vec2 t = texture2D(tHands, vUv).rg; float edge = smoothstep(uLeaf.x + 51.3 - 35. * smoothstep(0., 60., -uLeaf.x), uLeaf.x + 52.7 - 35. * smoothstep(0., 60., -uLeaf.x), vEnd) * smoothstep(uLeaf.z - 21.3 + 7. * smoothstep(0., 60., -uLeaf.x), uLeaf.z - 22.7 + 7. * smoothstep(0., 60., -uLeaf.x), vEnd); t.g = smoothstep(.35, .65, t.g) * edge; if (t.g < .02) discard;
    float s = 1. - clamp(abs(vV.x) / 1420., 0., 1.), seen = smoothstep(0., .012, uDrawn.x * 1.03 - s), hot = exp(-max(uDrawn.x * 1.03 - s, 0.) * 22.) * step(uDrawn.x, .999), r = length(vA - vec2(960., 570.));
    float n = noise(vUv * vec2(150., 122.)) * .16 + noise(vUv * vec2(36., 29.)) * .22, ink = smoothstep(0., .10, uDrawn.y * 1.5 - s - n), gone = smoothstep(-60., 60., uDrawn.z - r - n * 260.); ink *= 1. - gone;
    float lines = 0.; if (ink < .999) {
      float g = textureLod(tHands, vUv, 2.4).g, outline = 1. - smoothstep(.70, .93, g), l = (abs(vV.x) + vUp * 1.15) / 21., w = fwidth(l), i = floor(l), f = abs(fract(l) - .5); lines = smoothstep(.5 - w * 1.5 - .035, .5 - w * .4, f) * smoothstep(1.2, .5, w) * (.42 + .3 * step(.5, fract(i * .25)));
      float m = vUp / 17., wm = fwidth(m), fm = abs(fract(m) - .5); lines = max(lines, smoothstep(.5 - wm * 1.4 - .02, .5 - wm * .4, fm) * .34 * smoothstep(.8, .3, wm)); lines = max(max(lines, outline), t.r * .20);
    }
    float amount = t.r; if (uDrawn.w < .999) amount *= step(dotAt(vUv * vec2(1136., 923.)), uDrawn.w * 1.02);
    float light = mix(lines, amount, ink) * seen, lit = max(max(wave(vA), hot), (1. - ink) * gone * exp(-max(uDrawn.z - r, 0.) / 240.)); gl_FragColor = vec4(mix(mix(vec3(.030, .028, .026), vec3(.071, .068, .064), ink), mix(BONE, GOLD, lit), light), t.g * seen * smoothstep(0., .12, uDrawn.w));
  }`;
// the gold star. At: x, y, height, how much of it is in front of everything   spark: size, how strong the flash, how it is turned
export const sparkVert = /* glsl */ `${STAND}
  uniform vec3 uAt; varying vec2 vQ; void main() { vQ = position.xy; gl_Position = stand(uAt.xy + vQ, uAt.z); }`;
export const sparkFrag = /* glsl */ `${INKS} ${NOISE}
  uniform vec4 uSpark; uniform float uPx; varying vec2 vQ;
  void main() {
    float c = cos(uSpark.z), s = sin(uSpark.z), w = uPx * .8 + .3, r = length(vQ); vec2 q = abs(vec2(vQ.x * c - vQ.y * s, vQ.x * s + vQ.y * c)); float k = uSpark.x * (1. + .7 * uSpark.y), star = pow(pow(q.x + .01, .62) + pow(q.y + .01, .62), 1.613) - k, a = smoothstep(w, -w, star);
    float n = 40., g = atan(vQ.y, vQ.x) / 6.28318 * n, i = floor(g), f = abs(fract(g) - .5), odd = mod(i, 2.), far = mix(118., 72., odd) * (.75 + .5 * hash(vec2(i, 4.))) * uSpark.y, near = k * 1.25 + 6. + 26. * (1. - uSpark.y), ray = smoothstep(.5 / n * 6.28318 * r * .16 + w, .5 / n * 6.28318 * r * .16 - w, f / n * 6.28318 * r) * step(near, r) * smoothstep(far, far * .72, r) * step(.02, uSpark.y);
    vec3 col = mix(GOLD, vec3(1., .95, .80), smoothstep(-k * .30, -k * .62, star)); a = max(a, ray); if (a < .01) discard; gl_FragColor = vec4(col, a);
  }`;

export const tailVert = /* glsl */ `${STAND}
  attribute vec3 at; attribute vec2 way; uniform float uPx; varying vec2 vT; void main() { vT = vec2(position.x, position.y); float w = (5.2 * pow(1. - position.x, 1.6) + uPx * .5) * step(.001, length(way)); gl_Position = stand(at.xy + vec2(-way.y, way.x) * position.y * w, at.z); }`;
export const tailFrag = /* glsl */ `${INKS} varying vec2 vT; void main() { gl_FragColor = vec4(mix(vec3(1., .90, .62), GOLD, vT.x * 2.), pow(1. - vT.x, 1.4) * smoothstep(1., .55, abs(vT.y))); }`;

// ---------------------------------------------------------------- the sky. It opens where the two fingers touched. The same paper, much darker, and everything on it is a dot or a line
// hole: how far the light has come, how far the dark behind it has, how strong the flash is, how much of the sky is there
const SKY = /* glsl */ `uniform vec4 uHole; uniform float uTurn; const vec3 NIGHT = vec3(.036, .034, .032);`;
export const skyVert = /* glsl */ `varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(vP.x - 960., 600. - vP.y, 0., 1.); }`;
export const skyFrag = /* glsl */ `${INKS} ${NOISE} ${DOTS} ${SKY}
  uniform sampler2D tPaper, tSky; uniform vec4 uQuiet; uniform float uPx; varying vec2 vP; const vec2 SPOT = vec2(960., 570.);
  float line(float d, float w) { return smoothstep(w + uPx * .9, w - uPx * .1, abs(d)); }
  void main() {
    vec2 d = vP - SPOT; float r = length(d), light = 1e5, dark = 1e5, ink = 0., ray = 0.; vec3 hot = BONE;
    if (uHole.y < 2600.) {   // it is still opening
      vec2 u = d / max(r, 1.); float wob = (noise(u * 2.6 + 7.) - .5) * .30 + (noise(u * 7. + uHole.x * .002) - .5) * .20 + (noise(d * .03) - .5) * .12; light = uHole.x * (1. + wob * .8) - r; dark = uHole.y * (1. + wob) - r;
      float g = dotAt(d * 1.15 + 90.), out_ = -light, in_ = max(light, 0.) / max(uHole.x - uHole.y, 1.);
      float thick = light > 0. ? (dark > 0. ? .92 * exp(-dark / (18. + uHole.y * .055)) : mix(1.05, .97, in_)) : .62 * exp(light / (12. + uHole.x * .05));   // light made of dots, close together at the edge
      ink = smoothstep(-.03, .03, thick - g) * step(.012, thick); hot = mix(GOLD, vec3(1., .97, .88), smoothstep(.45, .95, thick));
      if (uHole.z > .004 && light < 0.) { float n = 150., a = atan(d.y, d.x) / 6.28318 * n, i = floor(a), h = hash(vec2(i, 2.)), far = uHole.x + (120. + 760. * h * h) * uHole.z, w = (.5 - abs(fract(a) - .5)) / n * 6.28318 * r; ray = smoothstep(.9 + uPx, .3, abs(w - .5 / n * 6.28318 * r) - 2.4 * (1. - smoothstep(uHole.x, far, r))) * step(r, far) * step(.35, h); }
      if (light < 0. && max(ink, ray) < .01) discard;
    }
    vec3 c = NIGHT; if (dark > 0.) {
      vec2 S = vec2(1560., 1000.), q = vec2(180., 100.) + S - abs(mod(vP - vec2(180., 100.), 2. * S) - S); float paper = texture2D(tPaper, q / SHEET).r; c = NIGHT * .5 + vec3(.98, .97, .95) * paper * .20 * smoothstep(1500., 300., r) + paper * .05;
      float cs = cos(uTurn), sn = sin(uTurn); vec2 o = vec2(d.x * cs + d.y * sn, -d.x * sn + d.y * cs); float quiet = 1. - .9 * smoothstep(1.25, .55, length((vP - uQuiet.xy) / uQuiet.zw)), thick = texture2D(tSky, o / 4800. + .5).r * quiet, g = dotAt(o * 1.9);
      c = mix(c, BONE, smoothstep(-.05, .05, thick * .56 - g) * (.13 + .42 * thick));
      // the circles and hours of a star map
      float a = atan(o.y, o.x), chart = 0.; for (int i = 0; i < 6; i++) { float R = 330. + float(i) * float(i) * 34. + float(i) * 175.; chart = max(chart, line(r - R, .45) * (i == 1 ? .5 : .26)); }
      float hours = a / 6.28318 * 24., b = abs(fract(hours) - .5), w = (.5 - b) / 24. * 6.28318 * r; chart = max(chart, line(w, .4) * step(330., r) * .20); float R1 = 539., tick = a / 6.28318 * 360., tw = (.5 - abs(fract(tick) - .5)) / 360. * 6.28318 * r, five = step(abs(mod(floor(tick + .5) + 720., 5.)), .5);
      chart = max(chart, line(tw, .5) * step(R1, r) * step(r, R1 + mix(8., 17., five)) * .55); chart = max(chart, line(r - R1 - 17., .4) * .3);
      vec2 e = o - vec2(150., -70.); float er = length(e), dash = step(.42, fract(atan(e.y, e.x) / 6.28318 * 180.)); c = mix(c, BONE, chart * (.35 + .65 * quiet)); c = mix(c, GOLD, line(er - 735., .7) * dash * .62 * (.35 + .65 * quiet));
    }
    if (dark <= 0.) c = light > 0. ? GOLD * .55 : c; c = mix(c, light > 0. || ray < ink ? hot : mix(GOLD, BONE, .4), max(ink, ray)); float a = light > 0. ? 1. : max(ink, ray);
    if (uHole.w < .999) a *= smoothstep(-.10, .10, uHole.w * 1.2 - .1 - (.52 * noise(vP * .0045 + 2.) + .22 * noise(vP * .03) + .26 * dotAt(vP * 1.1)));
    gl_FragColor = vec4(c, a);
  }`;
// how a point goes round the middle, and the line it leaves
export const starVert = /* glsl */ `${SKY}
  attribute vec4 star; uniform float uPx, uSweep, uTime; varying vec3 vC;   // star: how far out, where on its circle, size, chance. sweep: how much of its circle it draws
  void main() {
    float a = star.y + uTurn - position.x * uSweep, r = star.x, w = max(star.z * (1. + .35 * sin(uTime * (1. + 2. * star.w) + star.w * 40.) * step(star.z, 1.6)), uPx * .60), k = min(1., star.z / (uPx * .60)); vec2 u = vec2(cos(a), sin(a)), p = u * (r + position.y * w) + vec2(-u.y, u.x) * (.5 - position.x) * 2. * w;
    vC = vec3(k * step(r, uHole.y) * (.55 + .45 * star.w) * mix(1., .55 + .45 * (1. - position.x), step(.004, uSweep)), step(.93, star.w), uHole.w); gl_Position = projectionMatrix * viewMatrix * vec4(p.x, 30. - p.y, 0., 1.);
  }`;
export const starFrag = /* glsl */ `${INKS} varying vec3 vC; void main() { gl_FragColor = vec4(mix(BONE, GOLD, vC.y), vC.x * smoothstep(.55, 1., vC.z)); }`;

// ---------------------------------------------------------------- the three pictures. Place: x, y, height of the sheet, how much of it is there   how: turned, tipped, moved by x, y
const PICTURE = /* glsl */ `
  uniform vec4 uPlace[3], uHow[3];
  vec2 inPicture(int i, vec2 c) {
    vec4 g = uHow[i]; if (i == 0) { float side = sign(c.x) * .284, k = smoothstep(-.20, -.14, c.y) * smoothstep(.02, .10, abs(c.x)); c.y += g.y * mix(c.x, side, k); }   // the beam tips, the pans hang straight
    float s = sin(g.x), o = cos(g.x); return uPlace[i].xy + vec2(c.x * o - c.y * s, c.x * s + c.y * o) * uPlace[i].z + g.zw;
  }`;
export const figVert = /* glsl */ `${STAND} ${PICTURE}
  varying vec2 vUv; varying float vI, vA; void main() { int i = int(position.z + .5); vUv = vec2(position.x / 1.5, position.y) + .5; vI = position.z; vA = uPlace[i].w; gl_Position = stand(inPicture(i, position.xy), 40.); }`;
export const figFrag = /* glsl */ `${INKS} ${DOTS} ${SKY}
  uniform sampler2D tFigs; varying vec2 vUv; varying float vI, vA;
  void main() {
    if (vA < .002) discard; vec3 m = vec3(vI < .5, vI > .5 && vI < 1.5, vI > 1.5); float y = clamp(vUv.y, .003, .997) * .5, sil = dot(texture2D(tFigs, vec2(vUv.x, y + .5), -.4).rgb, m), ink = dot(texture2D(tFigs, vec2(vUv.x, y), -.5).rgb, m);
    float a = smoothstep(-.08, .08, vA * 1.18 - .08 - dotAt(vUv * vec2(1350., 900.))) * max(sil, ink); if (a < .01) discard; gl_FragColor = vec4(mix(NIGHT, BONE, ink), a);
  }`;
// the gold lines and stars on them, and what is measured
export const lineVert = /* glsl */ `${STAND} ${PICTURE}
  attribute vec2 from, to; attribute vec4 info; uniform vec3 uStars; uniform float uPx, uTime; varying vec3 vL; varying vec2 vK;
  void main() {
    int i = int(info.x + .5); float t = i == 0 ? uStars.x : i == 1 ? uStars.y : uStars.z, k = clamp((t * 1.25 - info.y) / max(info.w, .08), 0., 1.); vK = vec2(info.z, k); float a = smoothstep(0., .02, t);
    if (info.z > .5 && info.z < 1.5) { float s = 30. * info.w * k * (1. + .10 * sin(uTime * 2. + info.y * 30.)); vec2 q = vec2(position.x * 2. - 1., position.y) * s; vL = vec3(q, info.w); gl_Position = stand(inPicture(i, from) + q, 62.); if (k * a < .001) gl_Position = vec4(2., 2., 2., 1.); return; }
    vec2 A = info.z > 1.5 ? from : inPicture(i, from), B = info.z > 1.5 ? to : inPicture(i, to), d = B - A; float l = max(length(d), .001); d /= l; float in_ = info.z > 1.5 ? 0. : min(13., l * .3); A += d * in_; l -= 2. * in_; float w = max(info.z > 1.5 ? 1.25 : .9, uPx * .6) + uPx * .5;
    vec2 p = A + d * l * k * position.x + vec2(-d.y, d.x) * position.y * w; vL = vec3(position.x * l * k, position.y * w, w); gl_Position = stand(p, info.z > 1.5 ? 0. : 58.); if (k * a < .001) gl_Position = vec4(2., 2., 2., 1.);
  }`;
export const lineFrag = /* glsl */ `${INKS} uniform float uPx, uStarsA; varying vec3 vL; varying vec2 vK;
  void main() {
    if (vK.x > .5 && vK.x < 1.5) { vec2 q = abs(vL.xy); float s = 13.5 * vL.z * vK.y, d = pow(pow(q.x + .01, .60) + pow(q.y + .01, .60), 1.667) - s, w = uPx * .7 + .3, a = smoothstep(w, -w, d), halo = smoothstep(11. * vL.z, 7. * vL.z, length(vL.xy)) * .85; gl_FragColor = vec4(mix(vec3(.036, .034, .032), mix(vec3(1., .96, .86), GOLD, smoothstep(-s * .5, -s * .1, d)), a), max(a, halo) * uStarsA); return; }
    gl_FragColor = vec4(GOLD, smoothstep(vL.z, vL.z - uPx * 1.1, abs(vL.y)) * (vK.x > 1.5 ? 1. : .95) * uStarsA);
  }`;
// the words. Each line comes up from behind its own foot and goes the same way
export const sayVert = /* glsl */ `${STAND}
  attribute vec4 info; uniform vec4 uSay; varying vec2 vUv; varying vec2 vK;
  void main() { float t = uSay[int(info.x + .5)], a = clamp(t * 1.9 - info.y * .13, 0., 1.), b = clamp((t - 1.) * 1.7 - info.y * .08, 0., 1.); a = 1. - pow(1. - a, 3.); b = b * b; float off = (1. - a) - b; vUv = uv; vK = vec2(info.z + off, step(.001, a) * step(b, .999)); gl_Position = stand(vec2(position.x, position.y + off * info.w), 0.); }`;
export const sayFrag = /* glsl */ `${INKS} uniform sampler2D tSay; varying vec2 vUv, vK; void main() { if (vK.y < .5 || vK.x > 1. || vK.x < 0.) discard; vec3 t = texture2D(tSay, vUv, -.6).rgb; float a = max(t.r, t.b * .94); gl_FragColor = vec4(mix(vec3(.036, .034, .032), mix(BONE, GOLD, step(.5, t.g)), t.r / max(a, .001)), a); }`;

// ---------------------------------------------------------------- the ink itself. On the arms, round the first words, in each of the three pictures, and on the arms again
export const dustVert = /* glsl */ `${STAND} ${HANDS} ${POSE} ${ARM} ${PICTURE} ${SKY}
  attribute vec4 home, more; attribute vec2 chance, land; uniform vec4 uNext; uniform float uPhase, uMany, uTrail, uPx, uTime, uWreath, uGlow; uniform vec3 uPush; varying vec4 vC;   // home: on the arms, on the scales   more: on the arrow, on the ship   push: the pointer, how strong   land: on the poster that follows   next: where that lies (x, y, size), how wet the ink is
  const float TAU = 6.28318;
  vec3 spot_(int i, float h) {
    vec3 o; if (i == 5) o = vec3(uNext.xy + land * vec2(1920., 1200.) * uNext.z, 0.); else if (i == 0) { vec2 q = home.xy * vec2(1536., 1248.), v; bool right = q.y > 624.; if (right) q.y -= 624.; float up; o = armAt(q, right, v, up); }
    else if (i == 1) { float r = uWreath + (uWreath * .10 + 940. * pow(chance.x, 1.7)) * chance.x + 26. * h, a = h * 37. * TAU + uTurn * .8 + uTime * .018 * (1.6 - chance.x); o = vec3(SPOT + vec2(cos(a), sin(a)) * r, (fract(h * 91.) - .5) * 240.); }
    else { vec2 c = i == 2 ? home.zw : i == 3 ? more.xy : more.zw; o = vec3(inPicture(i - 2, (c - .5) * 1.5), 44.); } return o;
  }
  vec3 on_(float ph, float h, float far, out float way) {
    int i = int(clamp(floor(ph), 0., 4.)); float f = clamp(ph - float(i), 0., 1.), late = i == 0 ? far * .55 : h * .42; f = clamp((f - late) / (1. - (i == 0 ? .55 : .42)), 0., 1.); f = i == 0 ? 1. - pow(1. - f, 2.2) : f * f * (3. - 2. * f); way = f;
    vec3 A = spot_(i, h), B = spot_(i + 1, h); if (f <= 0.) return A; if (f >= 1.) return B; vec2 a = A.xy - SPOT, b = B.xy - SPOT; float ra = length(a), rb = length(b), ta = atan(a.y, a.x), tb = atan(b.y, b.x), d = mod(tb - ta, TAU); if (i == 4) d = d > TAU * .5 ? d - TAU : d;
    float t = ta + d * f, r = mix(ra, rb, f) + (i == 0 ? 0. : (h - .5) * 90. * sin(f * 3.14159)), z = mix(A.z, B.z, f) + (i == 4 ? (260. + 620. * h) * sin(f * 3.14159) * (1. - f * .35) : (fract(h * 53.) - .5) * 260. * sin(f * 3.14159)); return vec3(SPOT + vec2(cos(t), sin(t)) * r, z);
  }
  void main() {
    float h = chance.y, way, w0, far = clamp(length((home.xy * vec2(1536., 1248.) - (home.y > .5 ? vec2(48., 902.) : vec2(1470., 290.)))) * SIZE / 920., 0., 1.); vec3 p = on_(uPhase, h, far, way), q = on_(max(uPhase - uTrail, 0.), h, far, w0);
    vec2 d = p.xy - uPush.xy; p.xy += normalize(d + .001) * uPush.z * 46. * exp(-dot(d, d) / 15000.);
    int i = int(clamp(floor(uPhase), 0., 4.)); bool flying = way > 0. && way < 1.; vec2 s = p.xy - q.xy; float l = length(s); vec2 u = l > .5 ? s / l : vec2(1., 0.); float size = mix(.75, 1.35, fract(h * 17.)) * (i == 1 || i == 0 ? 1.12 : 1.), w = max(size, uPx * .56);
    vec3 e = mix(p, q, position.x); e.xy += u * (1. - 2. * position.x) * w + vec2(-u.y, u.x) * position.y * w * (l > .5 ? 1. - .5 * position.x : 1.); gl_Position = stand(e.xy, e.z);
    float thin = smoothstep(5., 34., l), a = min(1., size / (uPx * .56)) * mix(1., smoothstep(.03, -.03, fract(h * 113.) - mix(1.1, uMany, thin)) * (.38 + .62 * fract(h * 71.)), thin); if (i == 0) a *= step(.0001, way); if (i == 4) a *= uNext.w; if (i > 0 && i < 4 && way >= 1. || i > 1 && way <= 0.) a *= uGlow; a *= .72 + .28 * sin(uTime * (1. + 3. * fract(h * 7.)) + h * 60.); a *= l > 60. ? mix(1., .5, smoothstep(60., 400., l)) : 1.;
    vC = vec4(mix(BONE, GOLD, max(step(.945, fract(h * 29.)), i == 0 ? (1. - way) * .8 : 0.)), a); if (a < .004) gl_Position = vec4(2., 2., 2., 1.);
  }`.replace(/BONE/g, 'vec3(.9098, .8941, .851)').replace(/GOLD/g, 'vec3(.9412, .7255, .2275)');
export const dustFrag = /* glsl */ `precision mediump float; varying vec4 vC; void main() { gl_FragColor = vC; }`;

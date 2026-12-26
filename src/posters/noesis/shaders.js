import { LIFT } from '../lib/stage.js';
import { LEAF } from '../lib/leaf.js';
const INKS = /* glsl */ `
  precision highp float;
  const vec3 DARK = vec3(.102, .098, .094), BONE = vec3(.9098, .8941, .851), LIME = vec3(.902, 1., .502), EDGE = vec3(.051, .047, .043);`;

export const paperVert = /* glsl */ `${LIFT}
  varying vec2 vP; void main() { vP = position.xy; gl_Position = place(vP, 0.); }`;
export const paperFrag = /* glsl */ `${INKS}
  uniform sampler2D tPaper, tType, tShadow; uniform float uShade, uSep, uBurst; varying vec2 vP; ${LEAF}
  void main() {
    vec3 c = leafText(leafAt(tPaper, vP), tType, vP, BONE, 1.);
    if (uShade > .003) {
      vec2 q = (vP - vec2(.30, .34) * 150. * uSep - vec2(116., 70.)) / .859375;
      c *= 1. - texture2D(tShadow, (q + 128.) / vec2(1280., 1536.)).r * (.62 - .34 * uBurst) * uShade;
    }
    gl_FragColor = vec4(laid(c, tPaper, vP, EDGE), 1.);
  }`;

export const typeVert = /* glsl */ `${LIFT}
  attribute float more; uniform float uSep; varying vec2 vP;
  void main() { vP = position.xy; gl_Position = place(vP, more * uSep); }`;
export const typeFrag = /* glsl */ `${INKS}
  uniform sampler2D tType; uniform vec3 uCaps; uniform vec2 uBar; varying vec2 vP;
  float box(vec4 r) { vec2 a = step(r.xy, vP) * step(vP, r.zw); return a.x * a.y; }
  void main() {
    vec4 t = texture2D(tType, vP / vec2(1920., 1200.), -.7);
    // each Fate's caption lights up as the thread passes her
    float lit = box(vec4(1088., 572., 1300., 612.)) * uCaps.x + box(vec4(1400., 572., 1580., 612.)) * uCaps.y + box(vec4(1680., 572., 1886., 612.)) * uCaps.z;
    t.rgb = mix(t.rgb, LIME, lit);
    // the refused line is stamped outwards from where the cut thread lands
    if (box(vec4(1093.2, 1092.6, 1880.8, 1127.4)) > .5) {
      float on = smoothstep(0., 2., uBar.y - abs(vP.x - uBar.x));
      t = mix(vec4(BONE, t.a * (1. - smoothstep(.2, .5, dot(t.rgb, vec3(.333))))), t, on);
    }
    gl_FragColor = t;
  }`;

export const plateFrag = /* glsl */ `${INKS}
  uniform sampler2D tFates, tPaper; uniform float uTime, uPx; varying vec2 vP; ${LEAF}
  void main() {
    vec2 uv = (vP - vec2(1091.6, 226.)) / vec2(790.8, 340.);
    float ink = texture2D(tFates, uv).r;
    // the night sky behind the Fates twinkles
    vec3 s[6]; s[0] = vec3(1340., 266., .0); s[1] = vec3(1355., 302.5, 1.7); s[2] = vec3(1544., 271.5, 2.6); s[3] = vec3(1680., 306., 4.1); s[4] = vec3(1663.5, 350., 5.2); s[5] = vec3(1623.5, 235., 3.3);
    for (int i = 0; i < 6; i++) { float d = length(vP - s[i].xy); if (d < 9.) ink *= 1. - .8 * pow(.5 - .5 * cos(uTime * (.9 + .13 * float(i)) + s[i].z), 6.) * smoothstep(9., 7., d); }
    vec2 e = min(vP - vec2(1092., 226.), vec2(1882., 566.) - vP); float d = min(e.x, e.y), w = max(uPx, .3) * .6;
    ink = max(ink, 1. - smoothstep(1.8 - w, 1.8 + w, d));
    gl_FragColor = vec4(mix(leafAt(tPaper, vP), BONE, ink), smoothstep(-w, w, d));
  }`;

export const dialVert = /* glsl */ `${LIFT}
  uniform float uSep; varying vec2 vP; void main() { vP = position.xy; gl_Position = place(vP, 60. * uSep); }`;
export const dialFrag = /* glsl */ `${INKS}
  uniform sampler2D tDial; uniform float uSpin, uPulse; varying vec2 vP;
  void main() {
    vec2 q = vP - vec2(580., 426.), gx = dFdx(q) / 700., gy = dFdy(q) / 700.; float r = length(q);
    if (r > 350. || r < 250.) discard;
    float still_ = texture2DGradEXT(tDial, q / 700. + .5, gx, gy).g;
    // a thought runs round the loop and the teeth rise as it goes by
    float a = atan(q.x, -q.y), d = mod(a - uPulse + 3.14159, 6.28318) - 3.14159, lift_ = exp(-d * d * 14.) + .55 * exp(-pow(d + .55, 2.) * 30.);
    float rr = r > 322. ? 322. + (r - 322.) / (1. + lift_ * .95) : r;
    float c = cos(uSpin), s = sin(uSpin); vec2 p = q * (rr / r); p = vec2(c * p.x + s * p.y, -s * p.x + c * p.y);
    float turning = texture2DGradEXT(tDial, p / 700. + .5, gx, gy).r;
    gl_FragColor = vec4(BONE, max(still_, turning));
  }`;

// ---- the marble. Every piece has its own place, turn and centre in a small table
export const stoneVert = /* glsl */ `${LIFT}
  attribute float piece, kind; attribute vec3 facing;
  uniform highp sampler2D tMove; uniform float uCount, uSep;
  varying vec2 vP; varying float vKind, vLit, vZ, vGlow; varying vec3 vW;
  vec3 spin(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
  void main() {
    float u = (piece + .5) / uCount;
    vec4 m = texture2D(tMove, vec2(u, .1667)), q = texture2D(tMove, vec2(u, .5)), c = texture2D(tMove, vec2(u, .8333));
    vP = position.xy; vZ = position.z; vKind = kind;
    vec3 C = lift(c.xy, (c.z + 40.) * uSep), w = C + spin(q, lift(vP, (position.z + 40.) * uSep) - C) + m.xyz;
    vec3 n = spin(q, facing), L = normalize(vec3(.45, .55, .70));
    vLit = kind < .5 ? dot(n, L) - dot(facing, L) : dot(n, L);
    vW = w; vGlow = m.w; gl_Position = seen(w);
  }`;
export const stoneFrag = /* glsl */ `${INKS}
  ${LEAF}
  uniform sampler2D tHead, tPaper; uniform float uSeam, uBurst; uniform vec3 uHeart;
  varying vec2 vP; varying float vKind, vLit, vZ, vGlow; varying vec3 vW;
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
  void main() {
    vec2 uv = (vP - vec2(116., 70.)) / vec2(880., 1100.);
    vec3 t = texture2D(tHead, uv).rgb;
    if (t.b < .02 || vGlow > .001 && noise(vP * .16) * .7 + noise(vP * .5) * .3 < vGlow) discard;
    vec3 c;
    if (vKind < .5) {
      vec3 bare = leafAt(tPaper, vP);
      c = mix(bare, BONE, t.r);
      c = mix(c, c * (1. + clamp(vLit, -.75, .1) * vec3(.85)), step(.002, abs(vLit)));
      // thread-light in the cracks, first when they open and again when the stone heals
      float d = t.g * 16.;
      c = mix(c, LIME, uSeam * (1. - smoothstep(.7, 1.7, d)));
      c = mix(c, LIME * .55, uSeam * .35 * exp(-d * .5) * (1. - t.r));
    } else {
      // broken stone: light and shade in dots, like the engraving
      vec2 q = vKind > 1.5 ? vec2(vP.x * .8 + vP.y * .9, vZ * 1.05) : vP;
      float n = noise(q * .62) * .62 + noise(q * 1.45 + 9.) * .38, aa = clamp(fwidth(n) * 1.1, .02, .5);
      float tone = vKind > 1.5 ? .36 + .30 * vLit : .17 + .20 * vLit;
      float near = exp(-length(vW - uHeart) / 105.) * uBurst;
      tone += near * .30;
      c = mix(DARK, mix(BONE, LIME, clamp(near * 1.5, 0., .85)), smoothstep(n - aa, n + aa, tone) * .96);
    }
    gl_FragColor = vec4(c, t.b);
  }`;

// ---- thread: a ribbon that always faces the camera
export const threadVert = /* glsl */ `${LIFT}
  attribute vec2 more;                       // point number, side
  uniform highp sampler2D tLine; uniform float uPoints, uWide, uSep, uLocal; uniform vec4 uBall; uniform vec3 uTurn;
  varying float vSide, vAt, vPix; varying vec3 vN;
  vec4 raw(float i) { return texture2D(tLine, vec2((clamp(i, 0., uPoints - 1.) + .5) / uPoints, .5)); }
  vec3 turn3(vec3 p) { float a = uTurn.x, b = uTurn.y; p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz; p.yz = mat2(cos(b), -sin(b), sin(b), cos(b)) * p.yz; return p; }
  vec3 at(float i) { vec4 p = raw(i); return uLocal > .5 ? uBall.xyz + turn3(p.xyz) * uBall.w : lift(p.xy, p.z * uSep); }
  void main() {
    float i = more.x; vec3 p = at(i), t = at(i + 1.) - at(i - 1.), v = normalize(cameraPosition - p);
    float far = -(viewMatrix * vec4(p, 1.)).z, px = 2. * far * ${Math.tan(Math.PI / 12).toFixed(8)} / uTurn.z, w = uWide * .5 * (uLocal > .5 ? uBall.w : 1.) * (1. - (uLocal > .5 ? 0. : p.z / uHome.z)), o = w + px;
    vec3 s = cross(t, v); s = length(s) > 1e-4 ? normalize(s) : vec3(0.);
    vSide = more.y * o / max(w, 1e-4); vPix = px / max(w, 1e-4); vAt = i; vN = uLocal > .5 ? normalize(p - uBall.xyz) : v;
    gl_Position = seen(p + s * more.y * o);
  }`;
export const threadFrag = /* glsl */ `${INKS}
  uniform vec2 uSpan; uniform float uLocal; varying float vSide, vAt, vPix; varying vec3 vN;
  void main() {
    if (vAt < uSpan.x || vAt > uSpan.y) discard;
    float a = 1. - smoothstep(1. - vPix * .5, 1. + vPix * .5, abs(vSide));
    vec3 c = LIME;
    if (uLocal > .5) {
      float core = 1. - smoothstep(.56 - vPix * .4, .56 + vPix * .6, abs(vSide)), twist = smoothstep(.0, .5, sin(vAt * 5. + vSide * 2.4));
      c = mix(EDGE, LIME * mix(.62, 1., clamp(dot(vN, vec3(.4, .5, .75)) * .8 + .35, 0., 1.)), core * mix(.55, 1., twist));
      if (a < .5) discard; a = 1.;
    }
    gl_FragColor = vec4(c, a);
  }`;

// ---- the dot where the thread is tied, and the arrow on its end
export const markVert = /* glsl */ `${LIFT}
  uniform vec4 uAt; uniform vec2 uFace; uniform float uSep; varying vec2 vQ;
  void main() { vQ = position.xy; vec2 d = uFace; gl_Position = place(uAt.xy + (d * vQ.x + vec2(-d.y, d.x) * vQ.y) * uAt.w, uAt.z * uSep); }`;
export const dotFrag = /* glsl */ `${INKS} uniform float uPx; varying vec2 vQ;
  void main() { gl_FragColor = vec4(LIME, 1. - smoothstep(7.5 - uPx * .6, 7.5 + uPx * .6, length(vQ))); }`;
export const arrowFrag = /* glsl */ `${INKS} uniform float uPx, uTail; varying vec2 vQ;
  void main() {
    // tip at 0, base 14.4 back, 9 either side; the cut-off tail hangs on behind it
    float a = (-vQ.x * .5305 - abs(vQ.y) * .8477), b = vQ.x + 15.3, d = min(a, b), w = uPx * .6;
    float tail = abs(vQ.y - sin((vQ.x + 15.) * .13) * 5. * smoothstep(-15., -40., vQ.x)) - 1.6;
    float k = smoothstep(-w, w, d);
    k = max(k, uTail * (1. - smoothstep(-w, w, tail)) * step(vQ.x, -12.) * step(-15. - 52. * uTail, vQ.x));
    gl_FragColor = vec4(LIME, k);
  }`;

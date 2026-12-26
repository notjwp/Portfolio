import { LIFT } from '../lib/stage.js';
import { LEAF } from '../lib/leaf.js';
const INKS = /* glsl */ `
  precision highp float;
  const vec3 INK = vec3(.0392, .0353, .0275), PALE = vec3(.7843, .7529, .6824), VIOLET = vec3(.3569, .1686, .8392), GLOW = vec3(.56, .40, 1.), SPINE = vec3(.0392, .0353, .0275);`;
// one light model for everything: a lamp you hold, the forge, the key being pressed, and morning coming back
const LIGHT = /* glsl */ `
  uniform float uDark, uFire, uCast; uniform vec4 uLamp, uDawn, uHot; uniform vec3 uBoard;
  float night(vec3 w) { return uDark * smoothstep(uDawn.z - 130., uDawn.z, length(w.xy - uDawn.xy)); }
  float slab(vec2 p, vec2 h) { vec2 d = abs(p) - h; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
  vec3 shine(vec3 w, vec3 n, float soft) {
    vec3 L = uLamp.xyz - w; float d = length(L), lamp = max(mix(dot(n, L / d), 1., soft), 0.) * exp(-dot(L.xy, L.xy) / 82000.) * uLamp.w;
    vec3 F = vec3(-852., 176., 40.) - w, V = uHot.xyz - w; float fire = (.35 + .65 * max(dot(n, normalize(F)), 0.)) * exp(-dot(F.xy, F.xy) / 26000.) * uFire, hot = exp(-dot(V, V) / 9000.) * uHot.w;
    vec3 dark = vec3(.040, .038, .052) + lamp * vec3(1.18, 1.04, .82) + fire * vec3(1.05, .74, .46) + hot * GLOW * .8;
    float r = length(w.xy - uDawn.xy), rim = uDark * step(1., uDawn.z) * exp(-pow((r - uDawn.z + 60.) / 46., 2.)) * .28;
    return mix(vec3(1.), dark, night(w)) + rim * vec3(1., .86, .6);
  }
  float shadow_(vec3 w) { return 1. - uCast * .62 * smoothstep(110., -60., slab(w.xy - uBoard.xy + vec2(-16., 26.), vec2(270., 74.))) * step(w.z, uBoard.z - 20.); }`;

export const flatVert = /* glsl */ `${LIFT}
  attribute float more; uniform float uSep; varying vec2 vP; varying vec3 vW;
  void main() { vP = position.xy; vW = lift(vP, more * uSep); gl_Position = seen(vW); }`;
export const paperFrag = /* glsl */ `${INKS} ${LIGHT}
  uniform sampler2D tPaper, tType; varying vec2 vP; varying vec3 vW; ${LEAF}
  void main() {
    vec3 c = laid(leafText(leafAt(tPaper, vP), tType, vP, INK, 1.), tPaper, vP, SPINE);
    gl_FragColor = vec4(c * shine(vW, vec3(0., 0., 1.), 0.) * shadow_(vW), 1.);
  }`;
export const typeFrag = /* glsl */ `${INKS} ${LIGHT}
  uniform sampler2D tType; varying vec2 vP; varying vec3 vW;
  void main() { if (vP.x < 34.) discard; vec4 t = texture2D(tType, vP / vec2(1920., 1200.), -.7); gl_FragColor = vec4(t.rgb * shine(vW, vec3(0., 0., 1.), .3) * shadow_(vW), t.a); }`;
export const ticksFrag = /* glsl */ `${INKS} ${LIGHT}
  uniform sampler2D tTicks; varying vec2 vP; varying vec3 vW;
  void main() { gl_FragColor = vec4(mix(INK, PALE * .5 * uLamp.w, night(vW) * .5), texture2D(tTicks, (vP - vec2(1150., 40.)) / vec2(470., 150.), -.7).r); }`;
export const forgeFrag = /* glsl */ `${INKS} ${LIGHT}
  uniform sampler2D tForge, tPaper; uniform float uPx, uBurn; varying vec2 vP; varying vec3 vW; ${LEAF}
  void main() {
    // only the flames and the volcano's smoke move
    vec2 p = vP; float flame = smoothstep(1., .6, length((vP - vec2(103., 420.)) / vec2(44., 66.))) * smoothstep(482., 440., vP.y), smoke = smoothstep(1., .4, length((vP - vec2(342., 336.)) / vec2(36., 34.))) * step(vP.x, 380.);
    p.x += flame * 3.4 * (sin(vP.y * .16 + uBurn * 5.2) - sin(vP.y * .16)) * .6 + flame * 1.6 * (sin(vP.y * .37 + vP.x * .1 + uBurn * 8.3) - sin(vP.y * .37 + vP.x * .1)); p.y += flame * 4. * (sin(vP.x * .19 + uBurn * 3.1) - sin(vP.x * .19));
    p += smoke * vec2(sin(vP.y * .11 + uBurn * .9) - sin(vP.y * .11), sin(vP.x * .1 + uBurn * .7) - sin(vP.x * .1)) * 1.8;
    float ink = texture2D(tForge, (p - vec2(62., 292.)) / vec2(320., 401.), -.7).r;
    vec2 e = min(vP - vec2(62., 292.), vec2(382., 693.) - vP); float d = min(e.x, e.y), w = max(uPx, .3) * .6;
    ink = max(ink, 1. - smoothstep(1.8 - w, 1.8 + w, d)); float n = night(vW);
    vec3 c = mix(leafAt(tPaper, vP), INK, ink) * shine(vW, vec3(0., 0., 1.), 0.); c += n * flame * uFire * (1. - ink) * vec3(.9, .55, .22);
    gl_FragColor = vec4(c, smoothstep(-w, w, d));
  }`;

// ---- the smith. His fingers bend at the knuckles, his gears turn, and in the dark he is worked metal
export const smithVert = /* glsl */ `${LIFT}
  attribute vec4 aBone; attribute vec2 aBend; uniform vec2 uFinger[6]; uniform float uSep; varying vec2 vP, vAt; varying vec3 vW;
  void main() {
    vec2 p = position.xy; vP = p; vec2 f = uFinger[int(aBend.x + .5)], d = p - aBone.xy; float w = aBend.y, a = f.x * w, c = cos(a), s = sin(a), along = dot(d, aBone.zw);
    d -= aBone.zw * along * f.y * w; p = mix(p, aBone.xy + vec2(c * d.x - s * d.y, s * d.x + c * d.y), step(.001, w)); vAt = p;
    vW = lift(p, 16. * uSep); gl_Position = seen(vW);
  }`;
export const smithFrag = /* glsl */ `${INKS} ${LIGHT}
  uniform sampler2D tSmith, tRelief, tPaper, tHand; uniform vec2 uGear; uniform float uBuild; varying vec2 vP, vAt; varying vec3 vW; ${LEAF}
  vec2 spin(vec2 p, vec2 c, float r, float a) { vec2 d = p - c; if (dot(d, d) > r * r) return p; float s = sin(a), k = cos(a); return c + vec2(k * d.x - s * d.y, s * d.x + k * d.y); }
  void main() {
    vec2 p = spin(spin(vP, vec2(1464.2, 865.6), 43.5, uGear.x), vec2(1503.1, 917.2), 27., uGear.y), o = vec2(978., 166.), k = vec2(800., 1000.);
    vec2 gx = dFdx(vP) / k * .55, gy = dFdy(vP) / k * .55; vec3 t = texture2DGradEXT(tSmith, (p - o) / k, gx, gy).rgb; t.g = texture2DGradEXT(tSmith, (vP - o) / k, gx, gy).g; if (t.g < .01) discard;
    vec3 q = texture2D(tRelief, (vP - o) / k).rgb, n = normalize(vec3(q.xy * 2. - 1., max(q.b, .25))), paper_ = leafAt(tPaper, vP);
    n = normalize(vec3(q.rg * 2. - 1., 0.) + vec3(0., 0., sqrt(max(0., 1. - dot(q.rg * 2. - 1., q.rg * 2. - 1.))))); float g = night(vW), high = q.b * 220.;
    vec3 L = uLamp.xyz - vW - vec3(0., 0., high * .35), S = normalize(L), H = normalize(S + vec3(0., 0., 1.)); float spec = pow(max(dot(n, H), 0.), 34.) * exp(-dot(L.xy, L.xy) / 50000.) * uLamp.w;
    vec3 day = mix(paper_, INK, t.r), metal = mix(paper_ * vec3(.98, .9, .78), INK + vec3(.05, .04, .035), t.r * .86);
    vec3 c = mix(day, metal * shine(vW + vec3(0., 0., high * .35), n, 0.) + spec * vec3(.55, .47, .34) * (1. - .7 * t.r), g) * mix(shine(vW, vec3(0., 0., 1.), 0.), vec3(1.), g);
    vec4 h = texture2D(tHand, (vP - vec2(996., 210.)) / vec2(206., 220.), -.7); vec2 in_ = step(vec2(996., 210.), vP) * step(vP, vec2(1202., 430.)); float a = h.r * in_.x * in_.y;
    c = mix(c, mix(mix(VIOLET, vec3(.8667, .8392, .7843), h.g / max(h.r, .01)), GLOW * (1. - .72 * uBuild), g * .8), a);
    gl_FragColor = vec4(c * shadow_(vW), max(t.g, a));
  }`;

// ---- eyes, gaze and voice: they light themselves
export const eyeFrag = /* glsl */ `${INKS} ${LIGHT} uniform float uPx, uBlink; attribute_ varying vec2 vP; varying vec3 vW;
  void main() { vec2 c = vP.x < 1383. ? vec2(1358.5, 311.4) : vec2(1408., 311.8), q = (vP - c) / vec2(7.5, 4. * uBlink); float d = length(q), g = night(vW), w = uPx * .22;
    float a = 1. - smoothstep(1. - w, 1. + w, d); gl_FragColor = vec4(mix(VIOLET, GLOW * 1.15, g), max(a, g * .5 * exp(-d * .9))); }`.replace('attribute_ ', '');
export const gazeVert = /* glsl */ `${LIFT}
  uniform vec4 uGaze, uBeam; uniform float uSep; varying vec2 vQ; varying vec3 vW; varying float vLen;   // uBeam: the raised key it lands on, and how much
  void main() {
    vec3 A = lift(uGaze.xy, 22. * uSep), B = mix(lift(uGaze.zw, 22. * uSep), uBeam.xyz, uBeam.w), d = B - A; vLen = length(d); d /= max(vLen, 1e-3);
    vec3 side = normalize(cross(normalize(cameraPosition - A), d)); vQ = vec2(position.x * vLen, position.y); vW = A + d * vQ.x + side * vQ.y; vW.z += uBeam.w * 390. * position.x * (1. - position.x); gl_Position = seen(vW);
  }`;
export const gazeFrag = /* glsl */ `${INKS} ${LIGHT} uniform float uPx, uFlow; varying vec2 vQ; varying vec3 vW; varying float vLen;
  void main() {
    float w = uPx * .6, s = mod(vQ.x - uFlow + 3.635, 12.462), dash = smoothstep(-w, w, s) * smoothstep(-w, w, 7.27 - s) + smoothstep(-w, w, s - 12.462), g = night(vW);
    float a = dash * (1. - smoothstep(1.3 - w, 1.3 + w, abs(vQ.y))) * step(0., vQ.x) * step(vQ.x, vLen);
    gl_FragColor = vec4(mix(VIOLET, GLOW * 1.2, g), max(a, g * .35 * exp(-abs(vQ.y) * .55)));
  }`;
export const voiceVert = /* glsl */ `${LIFT}
  attribute vec3 more; uniform float uSep, uVoice[14]; varying vec2 vQ; varying float vH; varying vec3 vW;
  void main() { float h = more.y * uVoice[int(more.z + .5)]; vH = h; vQ = vec2(position.x - more.x, position.y * (h + 3.)); vW = lift(vec2(position.x, 363. + vQ.y), 22. * uSep); gl_Position = seen(vW); }`;
export const voiceFrag = /* glsl */ `${INKS} ${LIGHT} uniform float uPx; varying vec2 vQ; varying float vH; varying vec3 vW;
  void main() { float w = uPx * .6, d = length(vec2(vQ.x, max(abs(vQ.y) - vH, 0.))); gl_FragColor = vec4(mix(VIOLET, GLOW, night(vW)), 1. - smoothstep(1.5 - w, 1.5 + w, d)); }`;

// ---- the little keyboard in Fig. II, and the line being typed above it
export const rowsFrag = /* glsl */ `${INKS} ${LIGHT}
  uniform sampler2D tCaps; uniform float uHold[26], uPx; uniform vec3 uRows; varying vec2 vP; varying vec3 vW;
  float box(vec2 p, vec2 c, vec2 h) { vec2 d = abs(p - c) - h; return max(d.x, d.y); }
  void main() {
    int row = vP.y < 1075. ? 0 : vP.y < 1117. ? 1 : 2; float r = float(row), y0 = row == 0 ? 1039.9 : row == 1 ? 1079.9 : 1123.9, x0 = row == 0 ? 80.9 : row == 1 ? 118.4 : 193.4, count = row == 0 ? 10. : row == 1 ? 9. : 7.;
    float lit = row == 0 ? uRows.x : row == 1 ? uRows.y : uRows.z, w = uPx * .6, mid = y0 + 15.1, i = clamp(floor((vP.x - x0 + 4.4) / 75.), 0., count - 1.), hold = 0.; int id = int(i) + (row == 0 ? 0 : row == 1 ? 10 : 19);
    for (int j = 0; j < 26; j++) if (j == id) hold = uHold[j];
    float d = box(vP, vec2(x0 + i * 75. + 33.1, mid), vec2(33.1, 15.1)), line = 1. - smoothstep(.9 - w, .9 + w, abs(d)), fill = (1. - smoothstep(-w, w, d)) * hold, t = texture2D(tCaps, (vP - vec2(62., 1034.)) / vec2(790., 126.), -.7).r;
    float band = (1. - smoothstep(-w, w, abs(vP.y - (r < 1.5 ? mid + (r < .5 ? 0. : 0.) : mid)) - 20.)) * lit; vec3 ink = mix(INK, PALE, lit);
    vec4 c = vec4(VIOLET, band); float a = max(line, max(fill, t)); vec3 on = mix(ink, VIOLET, t * hold); c = vec4(mix(c.rgb, on, a), max(c.a, a));
    float g = night(vW); gl_FragColor = vec4(c.rgb * shine(vW, vec3(0., 0., 1.), .3) + g * .35 * VIOLET * band, c.a);
  }`;
export const lineFrag = /* glsl */ `${INKS} ${LIGHT}
  uniform sampler2D tRest, tLive; uniform float uLive, uCaret, uBlinkOn, uPx; varying vec2 vP; varying vec3 vW;
  void main() {
    vec2 uv = (vP - vec2(62., 993.)) / vec2(790., 36.), t = mix(texture2D(tRest, uv, -.7).rg, texture2D(tLive, uv).rg, uLive); float w = uPx * .6;
    vec4 c = vec4(mix(INK, PALE, clamp(t.g / max(t.r, .01), 0., 1.)), t.r); vec2 q = abs(vP - vec2(uCaret + 1.2, 1010.)) - vec2(1.2, 9.); float k = (1. - smoothstep(-w, w, max(q.x, q.y))) * uBlinkOn;
    c = mix(c, vec4(VIOLET, 1.), k); gl_FragColor = vec4(c.rgb * shine(vW, vec3(0., 0., 1.), .3), c.a);
  }`;

// ---- the keys: an arc of paper that lifts off, unbends and becomes a real keyboard
export const keyVert = /* glsl */ `${LIFT}
  attribute float aKey; attribute vec3 aSide; attribute vec4 aArc; attribute vec2 aSeat;   // arc: radius, angle, half depth, half angle
  uniform vec3 uBoard; uniform float uBuild, uSep, uHold[26], uPress[26];
  varying vec2 vQ, vR; varying vec3 vW, vN; varying float vTop, vHold, vSolid, vRow, vWide; varying vec2 vL;
  void main() {
    int id = int(aKey + .5); float hold = uHold[id], press = uPress[id], top = position.z, m = 1. + 1.2 / aArc.z * top;
    float wait = abs(aSeat.x) / 600. + (aSeat.y < -1. ? .0 : aSeat.y < 1. ? .16 : .3), t = clamp(uBuild * 1.7 - wait, 0., 1.); t = t * t * (3. - 2. * t);
    vec2 l = position.xy * m; float r = aArc.x + l.y * aArc.z, a = aArc.y + l.x * aArc.w; vec2 rest = vec2(1383.5, 320.) + r * vec2(sin(a), -cos(a)); vR = rest;
    vec2 mid = vec2(1383.5, 320.) + aArc.x * vec2(sin(aArc.y), -cos(aArc.y)); rest = mid + (rest - mid) * (1. - .09 * press);
    vec3 A = lift(rest, 20. * uSep), M = lift(mid, 20. * uSep), size = vec3(mix(27., 22.5, top), mix(27., 22.5, top), 25.);
    vec3 C = uBoard + vec3(aSeat, -13. * press), off = mix(A - M, vec3(l.x * size.x, l.y * size.y + top * 1.5, (top * 1. - .0) * size.z), t);
    // a half roll on the way over
    float roll = sin(3.14159 * t) * (1.3 + aSeat.x * .002), c = cos(roll), s = sin(roll); off.yz = vec2(c * off.y - s * off.z, s * off.y + c * off.z);
    vec3 N = top > .5 && abs(aSide.z) > .5 ? normalize(vec3(-l.x * .16, -l.y * .16, 1.)) : normalize(vec3(aSide.xy, .18)); N.yz = vec2(c * N.y - s * N.z, s * N.y + c * N.z);
    vW = mix(M, C, t) + off; vW.z += sin(3.14159 * t) * (120. + abs(aSeat.x) * .25); vN = N; vTop = abs(aSide.z); vHold = hold; vSolid = t; vRow = aSeat.y; vL = position.xy * m;
    vQ = vec2(aArc.w * aArc.x, aArc.z); vWide = position.z; gl_Position = seen(vW);
  }`;
export const keyFrag = /* glsl */ `${INKS} ${LIGHT}
  uniform sampler2D tArc, tPaper; uniform float uPx; varying vec2 vQ, vR, vL; varying vec3 vW, vN; varying float vTop, vHold, vSolid, vRow, vWide;
  void main() {
    vec3 n = normalize(vN); float g = night(vW), black = step(abs(vRow), 1.);
    vec2 q = (1. - abs(vL)) * vQ; float d = min(q.x, q.y), w = max(uPx, fwidth(d) * .8) * .6, t = texture2D(tArc, (vR - vec2(1160., 60.)) / vec2(450., 190.), -.7).r;
    vec3 base = mix(vTop > .5 ? texture2D(tPaper, vR / vec2(1920., 1200.)).rgb : vec3(.80, .75, .66), INK + g * .03, black), c; float a = 1., glow = 0.;
    if (vTop > .5) {
      vec3 letter = mix(INK, PALE, black), edge = mix(INK, VIOLET, vHold); base = mix(base, VIOLET, vHold); letter = mix(letter, PALE, vHold);
      c = mix(base, edge, (1. - smoothstep(2. - w, 2. + w, d)) * (1. - .55 * vSolid * black)); c = mix(c, letter, t); a = max(smoothstep(-w, w, d), smoothstep(0., .12, vSolid)); glow = max(vHold, t * black * .5);
    } else { c = mix(mix(base * .62, INK + g * .02, black), VIOLET * .8, vHold); if (vSolid < .02) discard; glow = vHold * .7; }
    vec3 L = normalize(uLamp.xyz - vW), H = normalize(L + normalize(cameraPosition - vW)); float spec = pow(max(dot(n, H), 0.), 26.) * uLamp.w * g * exp(-dot(uLamp.xy - vW.xy, uLamp.xy - vW.xy) / 60000.);
    vec3 day = vec3(mix(1., .74 + .36 * max(dot(n, normalize(vec3(-.35, .5, .8))), 0.), vSolid));
    vec3 lit = mix(day, mix(shine(vW, n, .12), vec3(vTop > .5 ? 1.05 : .8), vHold * .85), g);
    c = c * lit + spec * vec3(.42, .37, .30) + g * glow * mix(PALE * .55, GLOW * .42, vHold) * (vTop > .5 ? mix(t, 1., vHold * (1. - t)) : 1.);
    if (vTop > .5) c = mix(c, vec3(1.) * .95, t * vHold * g);
    gl_FragColor = vec4(c, a);
  }`;

// what is being typed, standing behind the keys
export const screenVert = /* glsl */ `${LIFT} uniform vec3 uBoard; uniform float uStack; varying vec2 vU;
  void main() { vU = position.xy; vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); gl_Position = seen(uBoard + vec3(0., 104., 30.) + vec3(position.x * 285., 0., 0.) + up * (13. + 49. * uStack - position.y * mix(13., 62., uStack))); }`;
export const screenFrag = /* glsl */ `${INKS} uniform sampler2D tLive; uniform float uScreen, uCaret, uBlinkOn, uPick, uStack; varying vec2 vU;
  void main() {
    // one long line on a wide screen; on a phone the words get their own row, larger
    vec2 q = vU * .5 + .5, px = uStack < .5 ? vec2(62., 993.) + q * vec2(790., 36.) : vec2((q.y < .5 ? 70. : 522.) + q.x * 330., 993. + fract(q.y * 2.) * 36.), uv = (px - vec2(62., 993.)) / vec2(790., 36.), gx = dFdx(q) * vec2(mix(1., .418, uStack), uStack + 1.) * .6, gy = dFdy(q) * vec2(mix(1., .418, uStack), uStack + 1.) * .6;
    vec2 t = texture2DGradEXT(tLive, uv, gx, gy).rg; vec3 c = mix(PALE * 1.2, INK, clamp(t.g / max(t.r, .01), 0., 1.)); float a = t.r;
    vec2 k2 = abs(px - vec2(uCaret + 1.2, 1010.)) - vec2(1.2, 9.); float k = (1. - smoothstep(-.6, .6, max(k2.x, k2.y))) * uBlinkOn; c = mix(c, GLOW, k); a = max(a, k);
    float pill = step(uPill.x, px.x) * step(px.x, uPill.y); c = mix(c, mix(GLOW, INK, clamp(t.g / max(t.r, .01), 0., 1.)), pill * uPick);
    gl_FragColor = vec4(c, a * uScreen);
  }`.replace('uniform float uScreen', 'uniform vec2 uPill; uniform float uScreen');
export const bulbVert = /* glsl */ `uniform vec4 uLamp; uniform float uGlare; varying vec2 vU; void main() { vU = position.xy; vec4 p = viewMatrix * vec4(uLamp.xyz, 1.); p.xy += position.xy * uGlare; gl_Position = projectionMatrix * p; }`;
export const bulbFrag = /* glsl */ `precision highp float; uniform vec4 uLamp; uniform float uDark; varying vec2 vU;
  void main() { float d = length(vU); if (d > 1.) discard; float a = (exp(-d * d * 1100.) * 1.1 + exp(-d * 26.) * .42 + .045 * exp(-d * 5.)) * (1. - d); gl_FragColor = vec4(vec3(1., .86, .6) * a * uDark * uLamp.w, 1.); }`;

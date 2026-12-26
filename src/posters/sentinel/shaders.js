import { LEAF } from '../lib/leaf.js';
// Every layer sits in poster units (1920 x 1200, y down). A layer lifted to height z is also
// shrunk towards the home camera, so from the front the page always looks exactly like the poster.
const lift = /* glsl */ `
  uniform vec3 uHome;   // home camera: poster x, poster y, distance
  vec4 place(vec2 p, float z) {
    vec2 q = mix(p, uHome.xy, z / uHome.z);
    return projectionMatrix * viewMatrix * vec4(q.x - 960., 600. - q.y, z, 1.);
  }`;
// a ring that runs over the page, from the red eye (the gaze) or from wherever you click: x, y, how far it is, strength
const ring = /* glsl */ `
  uniform vec4 uGaze, uTap;
  float bump(vec2 p, vec4 r, float w) { float d = (distance(p, r.xy) - r.z) / w; return exp(-d * d) * r.w; }
  float jolt(vec2 p) { return 70. * bump(p, uGaze, 150.) + 34. * bump(p, uTap, 90.); }`;

// ---- paper, with soft shadows of whatever has lifted off it
export const paperVert = /* glsl */ `
  ${lift}
  varying vec2 vP;
  void main() { vP = position.xy; gl_Position = place(position.xy, 0.); }`;
export const paperFrag = /* glsl */ `
  precision highp float;
  uniform sampler2D tPaper, tType, tShadow, tHalo;
  uniform float uShade, uSep, uSpin, uTilt, uPx;
  uniform vec2 uBar;
  varying vec2 vP;
  ${LEAF}
  ${ring}
  // rows of short engraved strokes, all pointing away from the middle
  float rays(vec4 r, float reach, float n) {
    vec2 q = vP - r.xy; float l = length(q), back = (r.z - l) / reach;
    if (r.w < .004 || back < 0. || back > 1.) return 0.;
    float row = floor(l / 26.), a = (atan(q.y, q.x) / 6.2831853 + .5) * n + row * .5, across = abs(fract(a) - .5) * l * 6.2831853 / n, along = fract(l / 26.);
    float thick = min(2.6, l * 2. / n) * (1. - back) * r.w, w = max(uPx * .75, .35);
    return (1. - smoothstep(thick - w, thick + w, across)) * smoothstep(.1, .16, along) * smoothstep(.9, .8, along) * step(.02, thick);
  }
  void main() {
    vec3 c = leafAt(tPaper, vP); float q = leafSpine(vP); if (q > 3. && q < 31.) c = mix(c, vec3(.0431, .0392, .0314), smoothstep(.12, .6, texture2D(tPaper, vec2(q, vP.y) / vec2(1920., 1200.), -.7).g) * leafWide());   // the line along the edge
    if (uShade > .003) {
      vec2 d = vec2(.34, .30) * uSep;
      vec2 q = ((vP - d * 235.) - vec2(926., 136.)) / .8203125;
      float s = texture2D(tShadow, (q + 128.) / vec2(1280., 1536.)).r * .62;
      vec2 r = abs(vP - d * 95. - vec2(661., 274.75)) - vec2(191., 238.75);
      s = max(s, .5 * (1. - smoothstep(-16., 16., max(r.x, r.y))));
      vec2 b = vP - d * 34.; s = max(s, .42 * texture2D(tType, b / vec2(1920., 1200.), 3.1).a * (b.y > 1036. && b.y < 1082. && b.x < 866. ? max(step(b.x, uBar.x), uBar.y) : 1.));
      vec2 h = vP - d * 130. - vec2(1342., 294.);
      h = mat2(cos(uSpin), -sin(uSpin), sin(uSpin), cos(uSpin)) * h;
      if (max(abs(h.x), abs(h.y)) < 255.) s = max(s, .42 * (1. - uTilt) * texture2D(tHalo, h / 512. + .5, 2.6).r);
      c *= 1. - s * uShade;
    }
    c = mix(c, vec3(.8, .2353, .0902), rays(uGaze, 420., 180.));
    c = mix(c, vec3(.0431, .0392, .0314), rays(uTap, 170., 72.));
    gl_FragColor = vec4(laid(c, tPaper, vP, vec3(.0392, .0353, .0275)), 1.);
  }`;

// ---- type: each block is its own small sheet
export const typeVert = /* glsl */ `
  ${lift}
  attribute float depth;
  uniform float uSep;
  varying vec2 vP;
  ${ring}
  void main() { vP = position.xy; gl_Position = place(position.xy, depth * uSep + jolt(vP)); }`;
export const typeFrag = /* glsl */ `
  precision highp float;
  uniform sampler2D tType;
  uniform vec2 uBar;   // line 43: how far the red reaches, and whether the snake has been put there
  varying vec2 vP;
  void main() {
    vec4 c = texture2D(tType, vP / vec2(1920., 1200.), -.7);
    if (vP.y > 1043.2 && vP.y < 1074.8 && vP.x < 859.) {
      float letters = smoothstep(.2, .7, c.b), red = max(step(vP.x, uBar.x), uBar.y);
      c = mix(vec4(.0431, .0392, .0314, letters * step(vP.x, 760.)), c, red);
    }
    gl_FragColor = c;
  }`;

// ---- halo
export const haloVert = /* glsl */ `
  ${lift}
  uniform float uSep, uSpin, uTilt;
  varying vec2 vH;
  varying float vNear;
  void main() {
    vH = position.xy;
    float c = cos(uSpin), s = sin(uSpin), t = uTilt * .92, r = uTilt * .16;
    vec2 q = vec2(c * vH.x - s * vH.y, s * vH.x + c * vH.y) * (1. + .06 * uTilt); vNear = q.y;
    vec2 p = vec2(q.x, q.y * cos(t)); p = vec2(cos(r) * p.x + sin(r) * p.y, -sin(r) * p.x + cos(r) * p.y);
    gl_Position = place(vec2(1342., 294. - 6. * uTilt) + p, (130. + 95. * uTilt) * uSep + q.y * sin(t));
  }`;
export const haloFrag = /* glsl */ `
  precision highp float;
  uniform sampler2D tHalo;
  uniform highp sampler2D tEyes;   // per eye: look along, look across, blink, red
  uniform float uTilt, uNear;
  varying vec2 vH;
  varying float vNear;
  const vec3 INK = vec3(.0392, .0353, .0275), RED = vec3(.8, .2353, .0902), PALE = vec3(.902, .8745, .8118);
  void main() {
    float r = length(vH);
    vec2 uv = vH / 512. + .5, gx = dFdx(uv), gy = dFdy(uv);
    float aa = length(vec2(dFdx(r), dFdy(r))) * .75;
    if (r > 253. || r < 172. || (uTilt > .001 && (vNear > 0.) != (uNear > .5))) discard;
    vec3 t = texture2DGradEXT(tHalo, uv, gx, gy).rgb;
    float k = floor(atan(vH.y, vH.x) / .17453293 + .5), a = k * .17453293;
    vec2 q = vec2(cos(a) * vH.x + sin(a) * vH.y, -sin(a) * vH.x + cos(a) * vH.y);
    vec4 e = texture2D(tEyes, vec2((mod(k + 36., 36.) + .5) / 36., .5));
    float line = t.r, white = 0.;
    vec3 ink = INK, under = mix(vec3(.8118, .7804, .7137), INK, line);
    float cover = max(line, t.g);
    if (r > 200.) {
      float inside = t.b * 17. - 8., mine = step(abs(q.y), 9.6);
      float in01 = smoothstep(-aa, aa, inside);
      float half_ = max(inside + abs(q.y), 0.), edge = half_ * (1. - e.z);
      float open = (1. - smoothstep(-aa, aa, abs(q.y) - edge)) * in01;
      ink = mix(INK, RED, e.w * mine);
      vec2 p = q - vec2(231., 0.) - e.xy;
      float rad = length(p);
      // ordinary eye: ink pupil with a glint. red eye: filled red, pale iris, ink pupil
      float pupil = (1. - smoothstep(5. - aa, 5. + aa, rad)) * smoothstep(1.4 - aa, 1.4 + aa, length(p - vec2(1.6, -1.6)));
      float lidLine = (1. - smoothstep(.7 - aa * .5, .7 + aa, abs(abs(q.y) - edge))) * in01 * smoothstep(.02, .12, e.z);
      float plain = max(max(line, pupil * open), lidLine);
      vec3 redIn = mix(RED, PALE, (1. - smoothstep(5.6 - aa, 5.6 + aa, rad)) * open);
      redIn = mix(redIn, INK, (1. - smoothstep(2.6 - aa, 2.6 + aa, rad)) * open);
      redIn = mix(redIn, INK, lidLine * .8);
      float redCover = max(line, in01);
      under = mix(INK, mix(RED, redIn, in01), e.w * mine);
      // in front of him the eyes are solid, or they would drown in his beard
      float solid = uNear * uTilt * in01; if (solid > 0.) under = mix(mix(PALE, INK, clamp(plain, 0., 1.)), under, max(e.w * mine, 1. - solid));
      cover = mix(max(plain, solid), redCover, e.w * mine);
    }
    gl_FragColor = vec4(under, cover);
  }`;

// ---- engraved sheets with eyes (Argus himself, and the snake plate)
export const inkVert = /* glsl */ `
  ${lift}
  attribute float relief;
  uniform float uSep, uBase, uRelief, uLean, uTime, uAlive;
  varying vec2 vP;
  ${ring}
  void main() {
    vP = position.xy;
    float rise = mix(1., mix(.3, 1., smoothstep(1190., 640., vP.y)), uLean);
    float breath = sin(uTime * 1.5), chest = exp(-pow((vP.y - 640.) / 230., 2.)), hem = smoothstep(1010., 1186., vP.y), live = uAlive * uLean;
    vec2 p = vP + live * vec2((vP.x - 1342.) * .012 * breath * chest + hem * 7. * sin(vP.x * .021 + uTime * 1.9), -2.4 * breath * chest);
    gl_Position = place(p, (uBase * rise + uRelief * relief) * uSep + live * 9. * breath * chest + (1. - uLean) * jolt(vec2(661., 275.)));
  }`;
export const inkFrag = /* glsl */ `
  precision highp float;
  ${LEAF}
  uniform sampler2D tPaper, tInk, tLid;
  uniform highp sampler2D tId, tEyes;
  uniform vec2 uOrg, uArt, uIds;
  uniform vec4 uClip;
  uniform float uScale, uCount, uFrame, uStir, uTime;
  varying vec2 vP;
  const vec3 INK = vec3(.0431, .0392, .0314), RED = vec3(.8, .2353, .0902), GLINT = vec3(.9255, .898, .8392);
  void main() {
    vec2 q = (vP - uOrg) / uScale;
    if (uFrame > .5) q += uStir * smoothstep(500., 720., q.y) * smoothstep(0., 90., min(q.x, uArt.x - q.x)) * smoothstep(0., 80., uArt.y - q.y) * vec2(13. * sin(q.y * .015 + uTime * 1.7 + 1.4 * sin(q.x * .008)), 6. * cos(q.x * .014 - uTime * 1.3));
    vec2 uv = q / uArt, gx = dFdx(uv), gy = dFdy(uv);
    float aa = max(length(vec2(dFdx(q.y), dFdy(q.y))), .12) * .75;
    vec3 f = texture2DGradEXT(tInk, uv, gx, gy).rgb;
    vec4 cl = vec4(vP - uClip.xy, uClip.zw - vP);
    float w = max(aa * uScale, .05), a = f.b * smoothstep(0., w, min(min(cl.x, cl.y), min(cl.z, cl.w)));
    if (a < .01) discard;
    vec3 c = leafAt(tPaper, vP), plain_ = c;
    float ink = f.r;
    float id = floor(texture2D(tId, uv).r * 255. + .5);
    if (id > .5) {
      float ex = (id - .5) / uCount;
      vec4 e = texture2D(tEyes, vec2(ex, .25)), d = texture2D(tEyes, vec2(ex, .75));   // centre, radius, red | look, blink, lit
      vec2 L = texture2DGradEXT(tLid, uv, gx, gy).rg * 64. - 8.;
      float open = smoothstep(-aa, aa, min(L.x, L.y)), gap = max(L.x + L.y, 0.);
      vec2 p = q - e.xy - d.xy;
      float rad = length(p);
      // the iris slides under the lids; what the lid used to hide is filled with ink
      vec2 src = uv - d.xy / uArt;
      vec2 S = texture2DGradEXT(tLid, src, gx, gy).rg * 64. - 8.;
      float hid = (1. - smoothstep(.2, 1.4, min(S.x, S.y))) * smoothstep(.0, 1.2, length(d.xy));
      float iris = (1. - smoothstep(e.z + 1.3 - aa, e.z + 1.3 + aa, rad)) * max(texture2DGradEXT(tInk, src, gx, gy).r, hid);
      ink = mix(ink, max(max(f.g, iris), f.r * (1. - smoothstep(.5, 3., min(L.x, L.y)))), open);
      float lit = d.w * (1. - e.w);
      if (lit > .004) {
        ink = mix(ink, max(1. - smoothstep(e.z * .42 - aa, e.z * .42 + aa, rad), smoothstep(e.z * .86 - aa, e.z * .86 + aa, rad)), lit * open * (1. - smoothstep(e.z - aa, e.z + aa, rad)));
        c = mix(c, RED, lit * open * (1. - smoothstep(e.z - aa, e.z + aa, rad)));
      }
      if (e.w > .5) {
        c = mix(c, RED, (1. - smoothstep(14.6 - aa, 14.6 + aa, rad)) * open);
        c = mix(c, GLINT, (1. - smoothstep(4.3 - aa, 4.3 + aa, length(p + vec2(8.1, 6.8)))) * open);
      }
      if (d.z > .004) {
        vec3 bare = plain_;
        float y = L.x - d.z * gap, lid = (1. - smoothstep(-aa, aa, y)) * open;
        // a closed lid: bare paper, one broken crease line, and a dark edge
        float crease = L.x - d.z * gap * .24;
        float fold = .75 * (1. - smoothstep(.16, .16 + aa * 2., abs(crease))) * smoothstep(8., 13., gap * d.z);
        c = mix(c, bare, lid);
        ink = mix(ink, fold, lid);
        ink = max(ink, (1. - smoothstep(.85, .85 + aa * 2., abs(y))) * open);
      }
    }
    c = mix(c, INK, ink);
    if (uFrame > .5) c = mix(INK, c, smoothstep(1. - w, 1. + w * .5, min(min(cl.x, cl.y), min(cl.z, cl.w))));
    gl_FragColor = vec4(c, a);
  }`;

// ---- the snakes: a tube bent along a path. The shader finds each ring of the body from how far the head has come
const body = /* glsl */ `
  attribute vec4 bit;
  uniform highp sampler2D tPath;
  uniform vec4 uSnake[5];   // how far the head is, length, thickness, length of the path
  uniform vec3 uHome;
  uniform float uSep, uTime, uFlat, uRear;
  vec3 spot(float s, int k) {
    float f = clamp(s / uSnake[k].w, 0., 1.) * 1023.; int i = int(min(floor(f), 1022.));
    vec4 q = mix(texelFetch(tPath, ivec2(i, k), 0), texelFetch(tPath, ivec2(i + 1, k), 0), f - float(i));
    float z = q.z * uSep + q.w; vec2 p = mix(q.xy, uHome.xy, z / uHome.z); return vec3(p.x - 960., 600. - p.y, z);
  }
  float far(int k) { float R = uSnake[k].z; return bit.x < .3 ? bit.x / .3 * 4.6 * R : mix(4.6 * R, uSnake[k].y, (bit.x - .3) / .7); }
  // the middle of the body at d behind the head, and which way it runs
  void spine(int k, float d, out vec3 P, out vec3 T, out vec3 side) {
    float s = max(uSnake[k].x - d, 0.), R = uSnake[k].z, still = k == 0 ? 1. - uFlat : 1., n = float(k);
    P = spot(s, k); T = normalize(spot(s + 6., k) - spot(s - 6., k)); side = normalize(vec3(-T.y, T.x, 0.) + 1e-5);
    float wind = R * .5 * sin(d * .36 / R - uTime * 2.4 + n * 1.7) * smoothstep(0., R * 9., d), sway = R * 1.1 * sin(uTime * 1.25 + n * 2.1) * (1. - smoothstep(0., R * 11., d)) * uRear;
    P += side * (wind + sway) * smoothstep(0., 90., s) * still;
  }`;
export const snakeVert = /* glsl */ `
  ${body}
  varying vec4 vB;     // distance behind the head, angle, which one, thickness
  varying vec3 vN, vW, vT;
  varying vec2 vS;     // place on the path, tongue
  void main() {
    int k = int(bit.z + .5); float R = uSnake[k].z, L = uSnake[k].y, d = far(k), a = bit.y; vec3 P, T, side;
    if (bit.w > .5) {
      float flick = smoothstep(.1, .5, sin(uTime * 1.9 + float(k) * 2.3)) * (.8 + .2 * sin(uTime * 34.)) * (k == 0 ? 1. - uFlat : 1.);
      spine(k, 0., P, T, side); P += T * R * (3.2 * bit.x * flick - .4) + side * a * R * .55; vN = vec3(0., 0., 1.);
      vB = vec4(bit.x, a, float(k), R);
    } else {
      spine(k, d, P, T, side); vec3 up = cross(T, side); float u = d / L;
      float trunk = mix(.68, 1., smoothstep(R * 4., L * .3, d)) * pow(clamp((1. - u) / .55, 0., 1.), .75), head = .66 * exp(-pow((d - R * 2.2) / (R * 1.05), 2.)), t = clamp(1. - d / (R * 1.5), 0., 1.), tip = sqrt(max(0., 1. - t * t));
      float fl = k == 0 ? uFlat : 0., w = mix(R * (trunk + head) * tip, 16., fl), h = mix(R * (trunk * .9 + head * .3) * tip, .4, fl);
      P += side * sin(a) * w + up * cos(a) * h; vN = normalize(side * sin(a) * max(h, .01) + up * cos(a) * max(w, .01));
      vB = vec4(d, a, float(k), R);
    }
    vW = P; vT = T; vS = vec2(uSnake[k].x - (bit.w > .5 ? 0. : d), bit.w); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.);
  }`;
const fate = /* glsl */ `
  uniform vec4 uGaze;
  uniform float uSettle, uPx;
  // what is left of a snake once the gaze has passed: noise breaks up into dots, like the print it came from
  float left(vec2 p, float k, float gone) {
    if (k < .5) return 1. - uSettle;
    vec2 g = mat2(.7071, -.7071, .7071, .7071) * p / 6.5; float r = length(fract(g) - .5), w = max(uPx / 6.5, .04), size = .78 * (1. - gone);
    return gone < .002 ? 1. : 1. - smoothstep(size - w, size + w, r);
  }
  float gone(vec2 p) { return clamp((uGaze.z - distance(p, uGaze.xy)) / 620., 0., 1.); }`;
export const snakeFrag = /* glsl */ `
  precision highp float;
  uniform float uFlat;
  ${fate}
  varying vec4 vB;
  varying vec3 vN, vW, vT;
  varying vec2 vS;
  const vec3 INK = vec3(.0431, .0392, .0314), RED = vec3(.8, .2353, .0902), PALE = vec3(.902, .8745, .8118);
  float cut(float edge, float v, float w) { return smoothstep(edge - w, edge + w, v); }
  void main() {
    if (vS.x < 0.) discard;
    vec2 page = vec2(vW.x + 960., 600. - vW.y); float done = gone(page), alpha = left(page, vB.z, done), R = vB.w, d = vB.x / R, a = vB.y;
    if (alpha < .01) discard;
    if (vS.y > .5) {   // tongue
      float fork = vB.x < .5 ? abs(a) : abs(abs(a) - (vB.x - .5) * 1.5), w = fwidth(a) * .8;
      alpha *= 1. - smoothstep(.16 - w, .16 + w, fork); if (alpha < .05) discard; gl_FragColor = vec4(RED, alpha); return;
    }
    float flatten = vB.z < .5 ? uFlat : 0., red = vB.z < .5 ? smoothstep(0., .22, done) : 0.;
    vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
    float light = clamp(dot(N, normalize(vec3(-.45, .5, .74))), 0., 1.), rim = abs(dot(N, normalize(V - vT * dot(V, vT) + 1e-4)));
    // scales: a slanted grid, each one filled with ink from its shaded corner
    float K = floor(R * .7 + 4.); vec2 q = vec2(a / 6.2831853 * K, d * .8), g = vec2(q.x + q.y, q.x - q.y), f = fract(g); float w = length(fwidth(g)) * .6;
    float edge = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)), slope = (f.x + 1. - f.y) * .5, back = .16 * sin(d * .9) * cos(a);
    float shine = smoothstep(.25, 1., light + back), scale = cut(.13, edge, w) * (1. - cut(.12 + .62 * shine, slope, w)), pale = mix(scale, .62 * shine * .7, smoothstep(.35, .9, w));
    // the head: strokes instead of scales, and an eye on each side
    float skull = 1. - smoothstep(3., 3.9, d), stroke = abs(fract(d * 2.6 + .25 * cos(a * 3.)) - .5) * 2., sw = fwidth(d * 2.6) * 1.2; pale = mix(pale, cut(1. - .8 * shine, stroke, sw), skull);
    vec2 eye = vec2(d - 1.75, (abs(a) - .98) * 1.05); float e = length(eye), ew = fwidth(e) + .01;
    pale = mix(pale, 0., 1. - cut(.46, e, ew)); pale = max(pale, 1. - cut(.33, e, ew)); pale = min(pale, max(cut(.07, abs(eye.y), ew), cut(.24, e, ew)));
    // a pale edge with a dark line inside it, so it reads on the page as well as on the dark robe and the picture
    float rw = fwidth(rim) * .8 + .01, inner = cut(.5, rim, rw); pale = max(pale * inner, 1. - cut(.27, rim, rw)) * smoothstep(3., 34., vS.x) * step(0., dot(N, V) + .05);
    vec3 c = mix(mix(INK, mix(RED, INK, .6 * (1. - shine) * (1. - inner * .3)), red), PALE, pale);
    c = mix(c, RED, flatten); gl_FragColor = vec4(c, alpha);
  }`;
export const trailVert = /* glsl */ `
  ${body}
  uniform vec4 uGaze;
  varying vec4 vB;
  varying float vGone;
  void main() {
    int k = int(bit.z + .5); float R = uSnake[k].z, d = far(k); vec3 P, T, side; spine(k, d, P, T, side);
    vGone = clamp((uGaze.z - distance(vec2(P.x + 960., 600. - P.y), uGaze.xy)) / 420., 0., 1.);
    vec2 q = vec2(P.x + .34 * P.z, P.y - .30 * P.z) + side.xy * bit.y * R * (1.35 + P.z * .0035) * smoothstep(1., .55, d / uSnake[k].y);
    vB = vec4(uSnake[k].x - d, bit.y, float(k), 1. / (1. + P.z * .006)); gl_Position = projectionMatrix * viewMatrix * vec4(q, 0., 1.);
  }`;
export const trailFrag = /* glsl */ `
  precision highp float;
  uniform float uShade, uSettle;
  varying vec4 vB;
  varying float vGone;
  void main() {
    if (vB.x < 0.) discard;
    gl_FragColor = vec4(vec3(.0392, .0353, .0275), .62 * uShade * vB.w * smoothstep(1., .35, abs(vB.y)) * (1. - (vB.z < .5 ? uSettle : vGone)));
  }`;

// ---- the looks themselves: one dashed line from every eye to the snake it has picked
export const lookVert = /* glsl */ `
  ${lift}
  attribute vec4 bit;     // along, side, which snake, a number of its own
  uniform vec4 uHeads[5];   // where the heads are, and how firmly they are watched
  uniform float uSep, uPx, uSight;
  varying vec4 vL;
  void main() {
    float z = position.z * uSep; vec2 q = mix(position.xy, uHome.xy, z / uHome.z); vec4 H = uHeads[int(bit.z + .5)];
    vec3 A = vec3(q.x - 960., 600. - q.y, z + 4.), D = H.xyz - A, P = A + D * bit.x; float l = length(D);
    vec3 side = normalize(cross(D, cameraPosition - P)); P += side * bit.y * uPx * 1.5;
    vL = vec4(bit.x * l, bit.y, H.w * step(bit.x, 1.), clamp(uSight * 1.5 - bit.w * .5, 0., 1.) * l); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.);
  }`;
export const lookFrag = /* glsl */ `
  precision highp float;
  uniform float uTime;
  varying vec4 vL;
  void main() {
    float dash = smoothstep(.32, .26, abs(fract((vL.x - uTime * 46.) / 13.) - .5)), a = dash * vL.z * step(vL.x, vL.w) * smoothstep(1., .45, abs(vL.y)) * smoothstep(8., 22., vL.x);
    if (a < .01) discard; gl_FragColor = vec4(.8, .2353, .0902, a * .85);
  }`;

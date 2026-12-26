import { LIFT } from '../lib/stage.js';
import { LEAF } from '../lib/leaf.js';
const INKS = /* glsl */ `
  precision highp float;
  const vec3 DARK = vec3(.051, .047, .043), BONE = vec3(.9098, .8941, .851), GOLD = vec3(.9412, .7255, .2275), SHADE = vec3(.066, .063, .058);
  const vec2 SHEET = vec2(1920., 1200.);`;
// how each stone lies now. Three numbers of four for each: where its middle is and how large it is drawn, how it is turned, how wide and high its shadow is and how high it is above the page
const POSE = /* glsl */ `uniform sampler2D tPose; vec4 pose(float id, int k) { return texelFetch(tPose, ivec2(k, int(id + .5)), 0); }
  vec3 turned(vec3 v, vec4 q) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }`;

export const flatVert = /* glsl */ `${LIFT} varying vec2 vP; void main() { vP = position.xy; gl_Position = place(vP, 0.); }`;
export const paperFrag = /* glsl */ `${INKS} uniform sampler2D tPaper, tType; varying vec2 vP; ${LEAF} void main() { gl_FragColor = vec4(laid(leafText(leafAt(tPaper, vP), tType, vP, BONE, 1.), tPaper, vP, DARK), 1.); }`;
export const typeVert = /* glsl */ `${LIFT} uniform vec4 uBox; varying vec2 vP, vUv; void main() { vUv = position.xy; vP = mix(uBox.xy, uBox.zw, vUv); gl_Position = place(vP, 0.); }`;
export const typeFrag = /* glsl */ `${INKS} uniform sampler2D tType; uniform vec2 uGround; varying vec2 vP, vUv;   // ground: its line, and how gold it is. The gold runs out from the middle
  void main() { if (vP.x < 34.) discard; vec4 t = texture2D(tType, vUv, -.7); if (vP.y > uGround.x - 3. && vP.y < uGround.x + 16.) t.rgb = mix(t.rgb, GOLD, smoothstep(0., 40., uGround.y * 940. - abs(vP.x - 960.))); gl_FragColor = t; }`;

// ---------------------------------------------------------------- where every stone is supposed to be: a dotted outline on the paper, seen only when the stone has gone
export const planVert = /* glsl */ `${LIFT} attribute vec3 info; uniform vec3 uAt; uniform float uPx; varying float vT, vS; void main() { float w = max(.7, uPx * .7) / uAt.z; vS = position.z; vT = info.z; gl_Position = place(uAt.xy + (position.xy + info.xy * position.z * w) * uAt.z, 0.); }`;
export const planFrag = /* glsl */ `${INKS} varying float vT, vS; void main() { float d = abs(fract(vT / 7.5) - .5) * 7.5; if (d > 1.5) discard; gl_FragColor = vec4(BONE, .50); }`;

export const shadowVert = /* glsl */ `${LIFT} ${POSE} varying vec2 vL, vH; varying vec2 vK;
  void main() { vec4 p = pose(position.z, 0), s = pose(position.z, 2); float up = max(s.z, 0.), blur = 6. + up * .24; vH = s.xy; vL = position.xy * (s.xy + blur); vK = vec2(blur, s.w * .62 / (1. + up / 260.)); gl_Position = seen(vec3(p.x + vL.x + up * .30, p.y - vL.y - up * .44, .5)); if (vK.y < .01) gl_Position = vec4(0., 0., 3., 1.); }`;
export const shadowFrag = /* glsl */ `${INKS} varying vec2 vL, vH; varying vec2 vK; void main() { vec2 q = abs(vL) - vH; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.); gl_FragColor = vec4(.02, .018, .016, vK.y * smoothstep(vK.x, -vK.x, d)); }`;

// ---------------------------------------------------------------- the stones. In front they are the engraving, everywhere else they are only an outline
export const stoneVert = /* glsl */ `${LIFT} ${POSE} attribute vec3 info, side; uniform vec4 uMid[96]; uniform float uDeep; varying vec2 vA, vL; varying vec3 vN; varying vec2 vK; varying vec2 vHalf;
  void main() { int i = int(info.x + .5); vec4 p = pose(info.x, 0), q = pose(info.x, 1); vA = position.xy + uMid[i].xy; vL = position.xy; vHalf = uMid[i].zw; vK = info.yz; vN = turned(vec3(side.x, -side.y, side.z), q);
    gl_Position = seen(p.xyz + turned(vec3(position.x * p.w, -position.y * p.w, position.z * uDeep), q)); }`;
export const stoneFrag = /* glsl */ `${INKS} uniform sampler2D tTemple, tCarved; varying vec2 vA, vL, vHalf; varying vec3 vN; varying vec2 vK;
  float carved(vec2 p, float k) { vec2 u = (p / k + vec2(200., 63.)) / vec2(400., 120.); return u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1. ? 0. : texture2D(tCarved, u).r; }
  void main() {
    float light = clamp(.34 + .80 * dot(normalize(vN), vec3(-.34, .44, .831)), .14, 1.05), w = fwidth(vK.y), line = 1. - smoothstep(1.25, 1.25 + w * 1.3, vK.y - w * .3);
    if (vK.x < .5) {
      vec2 t = texture2D(tTemple, vA / vec2(1536., 864.)).rg; t.g = smoothstep(.35, .65, t.g); if (t.g < .02) discard; vec3 c = mix(SHADE, BONE * light, t.r);
      vec2 n = vA - vec2(768., 134.); float a = carved(n, .84), deep = max(carved(n + vec2(1.7, 1.9), .84), a); c = mix(c, vec3(.05, .045, .04), deep); c = mix(c, GOLD * light, a); gl_FragColor = vec4(c, t.g); return;
    }
    vec3 c = SHADE * (.7 + .5 * light); if (vK.x > 1.5) c = mix(c, BONE * .62, carved(vec2(-vL.x, vL.y), min(vHalf.x / 100., vHalf.y / 46.)) * step(9., vHalf.y)); gl_FragColor = vec4(mix(c, BONE * mix(.62, 1., light), line), 1.);
  }`;

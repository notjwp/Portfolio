// The sheet is as large as the window: its worn edges lie along the edges of the window, whatever the shape of that is, and nothing but paper is in between.
// The picture of the paper is 1920 x 1200. Its edges (200 units deep) are moved outwards and the room that opens up is filled with more of the same paper, folded back and forth.
// What is printed on the sheet stays where it is. Beyond the sheet lies a board, seen when the camera moves away.
//   uLeaf  left, top, right, bottom of the sheet     uDesk  how much of the board can be seen (none while the sheet is still small, inside the poster before)
export const LEAF = /* glsl */ `
  #ifndef LEAF_SIZE
  #define LEAF_SIZE
  uniform vec4 uLeaf;
  #endif
  uniform float uDesk;
  float leafFold(float v, float a, float b) { float w = b - a; return b - abs(mod(v - a, 2. * w) - w); }
  // for one direction: the two places in the picture to look at, and how to blend them.   n: size, f: from where to where paper may be taken on the near and the far side, cut: how much of the dark rim is left out
  vec3 leafLine(float p, float lo, float hi, float n, vec4 f, vec2 cut) {
    if (lo < -.5 && p < f.x) return vec3(p - lo + cut.x, leafFold(p, f.x, f.y), smoothstep(f.x - 95., f.x - 5., p - lo + cut.x));
    if (hi > n + .5 && p > f.w) return vec3(n - hi + p - cut.y, leafFold(p, f.z, f.w), smoothstep(f.w + 95., f.w + 5., n - hi + p - cut.y));
    return vec3(p, p, 0.);
  }
  float leafWide() { return smoothstep(0., 60., -uLeaf.x); }   // 0: the poster as it is, with its dark strip on the left   1: room enough to do without the strip
  vec3 leafAt(sampler2D t, vec2 p) {
    const vec2 s = 1. / vec2(1920., 1200.); vec2 dx = dFdx(p) * s, dy = dFdy(p) * s; float k = leafWide();
    vec3 X = leafLine(p.x, uLeaf.x, uLeaf.z, 1920., vec4(200., 800., 1130., 1720.), vec2(35., 7.) * k), Y = leafLine(p.y, uLeaf.y, uLeaf.w, 1200., vec4(200., 1000., 200., 1000.), vec2(0.));
    vec3 c = vec3(0.); float x = X.z, y = Y.z;
    if (x < 1. && y < 1.) c += texture2DGradEXT(t, vec2(X.x, Y.x) * s, dx, dy).rgb * (1. - x) * (1. - y);
    if (x > 0. && y < 1.) c += texture2DGradEXT(t, vec2(X.y, Y.x) * s, dx, dy).rgb * x * (1. - y);
    if (x < 1. && y > 0.) c += texture2DGradEXT(t, vec2(X.x, Y.y) * s, dx, dy).rgb * (1. - x) * y;
    if (x > 0. && y > 0.) c += texture2DGradEXT(t, vec2(X.y, Y.y) * s, dx, dy).rgb * x * y;
    return c;
  }
  // the line of small text along the left edge moves with the edge. With no dark strip under it, it is printed in ink
  float leafSpine(vec2 p) { return p.x - uLeaf.x - 35. * leafWide(); }   // where in the picture of the lettering we are. Only 3 to 31 counts
  vec3 leafText(vec3 c, sampler2D t, vec2 p, vec3 ink, float a) { float q = leafSpine(p); if (q < 3. || q > 31.) return c; vec4 w = texture2D(t, vec2(q, p.y) / vec2(1920., 1200.), -.7); return mix(c, mix(w.rgb, ink, leafWide()), w.a * a); }
  // the finished paper with the board round it
  vec3 laid(vec3 c, sampler2D t, vec2 p, vec3 rim) {
    vec2 e = min(p - uLeaf.xy, uLeaf.zw - p); float d = min(e.x, e.y); if (d >= 4.) return c; if (d < 0. && uDesk < .999) { vec3 h = fract(vec3(floor(p / 2.6).xyx) * .1031); h += dot(h, h.yzx + 33.33); if (fract((h.x + h.y) * h.z) >= uDesk) discard; }   // it comes in grain by grain
    const vec2 s = 1. / vec2(1920., 1200.); vec3 b = texture2DGradEXT(t, vec2(leafFold(p.x, 1130., 1720.), leafFold(p.y, 200., 1000.)) * s, dFdx(p) * s, dFdy(p) * s).rgb;
    b *= .92 * mix(.58, 1., 1. - exp(min(d, 0.) / 60.)); return mix(d < 0. ? b : mix(rim, b, uDesk), c, smoothstep(0., 4., d));
  }`;
// where a page's paper lies: far wider than anything the camera can see.  grid: the part that needs to bend
export const DESK = [-6000, -5000, 7920, 6200];

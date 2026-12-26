// A scroll story is a list of stops. Each one frames a box of the poster from an angle:
//  at    where on the scroll        box   centre x, centre y, width, height in poster units
//  turn  camera to the side (deg)   rise  camera above (deg)     on  height of the sheet being framed
//  deep  how much the page moves in depth under the cursor (see stage.js): 1 all of it, 0 or left out none
// plus any extra numbers a poster wants to animate. Everything runs on curves that never overshoot.
//
// When another poster follows, the story does not end: the camera keeps going into a "door", a spot on this poster
// that the next one sits inside, shrunk. By the time it is in, the next poster fills the window and its own story carries on.
export function curve(xs, ys, first, last) {
  const n = xs.length, d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
  m[0] = first ?? d[0]; m[n - 1] = last ?? d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}
// a join carries as much of the speed across as the slower side can take
const carry = (a, b) => (a * b <= 0 ? 0 : Math.sign(a) * Math.min(3 * Math.min(Math.abs(a), Math.abs(b)), Math.sqrt(a * b)));
const RAD = Math.PI / 180;

// legs: [{ stops, unit (screens of scroll per 1 of "at"), door? }], one after another
export function buildTours(legs, aspect, tan) {
  const chain = legs.length > 1;
  const ready = legs.map(({ stops, door }) => {
    // on a continuous ride nothing waits on the flat view
    const list = chain && stops[1].box.every((v, i) => v === stops[0].box[i]) ? [stops[0], ...stops.slice(2)] : stops, flat = list[0].box;
    const same = (s) => s.box.every((v, i) => v === flat[i]), size = (s) => Math.max(s.box[3], s.box[2] / aspect) * (same(s) ? 1 : 1.03), far = size(list[0]) / 2 / tan;
    // a value left out of a stop keeps the one before it
    const full = []; for (const s of list) full.push({ roll: 0, door: 0, sway: 5, deep: 0, ...full.at(-1), ...s });
    // lifted sheets shrink towards the home camera, so aim at where the sheet really ends up
    const pts = full.map((s) => { const z = s.on * s.sep, f = z / far; return { ...s, x: s.box[0] + (flat[0] - s.box[0]) * f, y: s.box[1] + (flat[1] - s.box[1]) * f, z, h: Math.log(size(s) * (1 - f)) }; });
    return { pts, door, home: { x: flat[0], y: flat[1], h: size(list[0]), far } };
  });
  ready.forEach((r, i) => { if (r.door) { const next = ready[i + 1]; r.pts.push({ ...r.pts.at(-1), at: r.door.at, turn: 0, rise: 0, roll: r.door.rot, sway: next.pts[0].sway, door: 1, h: Math.log(next.home.h * r.door.scale) }); } });
  // how fast the camera is closing in where one poster becomes the next: the same on both sides
  const pace = (r, i, a, b) => (r.pts[b].h - r.pts[a].h) / (r.pts[b].at - r.pts[a].at) / legs[i].unit;
  const join = ready.map((r, i) => (r.door ? carry(pace(r, i, r.pts.length - 2, r.pts.length - 1), pace(ready[i + 1], i + 1, 0, 1)) : null));
  return ready.map((r, i) => {
    const { pts, door, home } = r, n = pts.length, xs = pts.map((s) => s.at), f = {}, unit = legs[i].unit, next = ready[i + 1]?.home;
    const h = curve(xs, pts.map((s) => s.h), i > 0 ? join[i - 1] * unit : undefined, door ? join[i] * unit : undefined);
    for (const k of Object.keys(pts[0])) if (!['at', 'box', 'on', 'x', 'y', 'z', 'h'].includes(k)) f[k] = curve(xs, pts.map((s) => s[k]), chain ? 0 : undefined, chain ? 0 : undefined);
    const start = i > 0 ? 0 : undefined, end = xs[n - 1];
    if (!door) { for (const k of ['x', 'y', 'z']) f[k] = curve(xs, pts.map((s) => s[k]), start); return { home, end, at(u, out) { for (const k in f) out[k] = f[k](u); out.h = Math.exp(h(u)); out.dive = 0; return out; } }; }
    // the way in: whatever separates the aim from the door shrinks along with the view, so it slides to the middle and stays there
    const from = pts[n - 2], to = pts[n - 1], h0 = Math.exp(from.h), h1 = Math.exp(to.h), POW = 1.4, a = xs[n - 2], e = 1e-4, speed = ((Math.exp(h(a + e)) - h0) / e / (h0 - h1)) * POW;
    const spot = (sep) => { const z = door.z * sep, q = z / home.far; return { x: door.x + (home.x - door.x) * q, y: door.y + (home.y - door.y) * q, z, k: door.scale * (1 - q) }; };
    const at0 = spot(from.sep), off = { x: from.x - at0.x, y: from.y - at0.y, z: from.z - at0.z }, head = xs.slice(0, -1), c = Math.cos(door.rot * RAD), s = Math.sin(door.rot * RAD), fx = next.x - 960, fy = next.y - 600;
    for (const k of ['x', 'y', 'z']) f[k] = curve(head, pts.slice(0, -1).map((v) => v[k]), start, off[k] * speed);
    return { home, end, at(u, out) {
      for (const k in f) out[k] = f[k](u); out.h = Math.exp(h(u)); out.dive = 0; if (u <= a) return out;
      const g = Math.max(0, (out.h - h1) / (h0 - h1)) ** POW; out.sep = from.sep * g; const d = spot(out.sep), w = d.k * (1 - g);
      out.x = d.x + off.x * g + (c * fx - s * fy) * w; out.y = d.y + off.y * g + (s * fx + c * fy) * w; out.z = d.z + off.z * g;
      out.dive = h1 / out.h; out.spot = d; return out;   // dive: size of the next poster, 1 when it fills the window
    } };
  });
}

// Real buttons and fields on a poster. A piece of html is held on the sheet by the same camera that draws the sheet, so the two never come apart.
// Its size in the page is its size on the poster at rest, which keeps the letters sharp.
import { Matrix4, Vector4 } from 'three';
import { TAN } from './stage.js';
const M = new Matrix4(), S = new Matrix4(), PV = new Matrix4(), V4 = new Vector4(), was = new WeakMap();
export const put = (node, key, value) => { let m = was.get(node); if (!m) was.set(node, (m = {})); if (m[key] === value) return; m[key] = value; node.style[key] = value; };
export const unpin = (node) => { if (!was.has(node)) return; for (const k in was.get(node)) node.style[k] = ''; was.delete(node); };
// x, y: its corner on the poster   z: how high its sheet is lifted   seen: 0..1
export function pin(node, { camera, U, W, H }, x, y, z, seen) {
  const shown = seen > 0.01; put(node, 'visibility', shown ? 'visible' : 'hidden'); put(node, 'opacity', String(+seen.toFixed(3))); if (!shown) return;
  const h = U.uHome.value, f = z / h.z, k = H / (2 * TAN * h.z); PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); S.set(W / 2, 0, 0, W / 2, 0, -H / 2, 0, H / 2, 0, 0, 0, 0, 0, 0, 0, 1);
  M.set((1 - f) / k, 0, 0, x * (1 - f) + h.x * f - 960, 0, -(1 - f) / k, 0, 600 - y * (1 - f) - h.y * f, 0, 0, 1, z, 0, 0, 0, 1).premultiply(PV).premultiply(S);
  const e = M.elements, w = e[15], r = (i, d) => +(e[i] / w).toFixed(d);
  put(node, 'left', '0px'); put(node, 'top', '0px'); put(node, 'transform', `matrix3d(${r(0, 5)},${r(1, 5)},0,${r(3, 8)},${r(4, 5)},${r(5, 5)},0,${r(7, 8)},0,0,1,0,${r(12, 2)},${r(13, 2)},0,1)`);
}
// where a point of the poster is in the window
export function spot({ camera, U, W, H }, x, y, z, out) {
  const h = U.uHome.value, f = z / h.z; V4.set(x * (1 - f) + h.x * f - 960, 600 - y * (1 - f) - h.y * f, z, 1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
  out[0] = (V4.x / V4.w / 2 + 0.5) * W; out[1] = (0.5 - V4.y / V4.w / 2) * H; return out;
}

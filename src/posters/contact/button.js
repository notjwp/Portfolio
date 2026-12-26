// The buttons are pieces of the same stone as the head: chipped at both ends, printed with the same specks, with the two other inks a little off. Under the word stands its Morse code.
// Point at one and it opens along a clean cut between the two; what is inside shows. Every one is painted at its own size, so the specks are never stretched.
import { morse } from './story.js';
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;'), INK = [10, 9, 7], BONE = [232, 228, 217], GOLD = [240, 185, 58], BROWN = [69, 42, 8], ROYAL = [92, 56, 237];
// the first word in Morse code, as one small drawing
const code = (text) => { let x = 1.2, d = ''; for (const c of text.split(' ')[0]) { for (const m of morse(c) ?? '') { const l = m === '-' ? 6 : 0; d += `M${x.toFixed(1)} 1.5h${l + 0.01}`; x += l + 4.3; } x += 3.6; } x -= 6.7; return `<svg viewBox="0 0 ${x.toFixed(1)} 3" style="width:calc(${x.toFixed(1)}*var(--b))"><path d="${d}"/></svg>`; };
const face = (t) => `<b>${esc(t)}</b>`;
export const button = (tag, cls, text, more = '') => `<${tag} class="btn ${cls}" ${more}><i class="plate one"></i><i class="plate two"></i><i class="core"></i><i class="half up" aria-hidden="true">${face(text)}</i><i class="half low" aria-hidden="true">${code(text)}</i><span class="size" aria-hidden="true">${esc(text)}</span><span class="sr">${esc(text)}</span></${tag}>`;
// another word on it. wide: it may grow
export const label = (n, text, wide) => { n.querySelector('.up').innerHTML = face(text); n.querySelector('.low').innerHTML = code(text); n.querySelector('.sr').textContent = text; if (wide) n.querySelector('.size').textContent = text; };
export const jolt = (n) => { n.classList.remove('jolt'); void n.offsetWidth; n.classList.add('jolt'); };

const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }, soft = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = soft(0, 1, x - i), v = soft(0, 1, y - j), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
function paint(n, w, h, u, seed) {   // u: device pixels in one unit of the poster
  const own = n.dataset.ink?.match(/[0-9a-f]{2}/gi).map((v) => parseInt(v, 16)), gold = own || n.classList.contains('gold'), cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = w; cv.height = h; const left = [], right = [], top = [], low = [];
  for (let y = 0; y < h; y++) { const q = y / u; left.push(u * (0.6 + 6.5 * noise(q / 13, seed) + 2.4 * noise(q / 3.6, seed + 9) + 1.1 * noise(q / 1.3, seed + 5))); right.push(w - u * (0.6 + 7 * noise(q / 15, seed + 31) + 2.6 * noise(q / 3.9, seed + 40) + 1.1 * noise(q / 1.3, seed + 44))); }
  for (let x = 0; x < w; x++) { const q = x / u, chip = (s) => u * (0.5 + 3.4 * soft(0.74, 0.92, noise(q / 8, s)) + 0.8 * noise(q / 2.2, s + 3)); top.push(chip(seed + 60)); low.push(h - chip(seed + 80)); }
  const shot = (tone) => { const im = g.createImageData(w, h), o = im.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.min(x - left[y], right[y] - x, y - top[x], low[x] - y); if (d <= -1) continue; const c = tone(x, y, d / u), k = (y * w + x) * 4; o[k] = c[0]; o[k + 1] = c[1]; o[k + 2] = c[2]; o[k + 3] = 255 * Math.min(1, d + 1); } g.putImageData(im, 0, 0); return `url(${cv.toDataURL()})`; };
  const grain = (x, y) => 0.62 * noise(x / u / 0.95, y / u / 0.95 + seed) + 0.38 * noise(x / u / 2.3 + 50, y / u / 2.3), light = (x, y) => 1.02 - 0.62 * soft(0.80, 1.02, x / w) - 0.40 * soft(0.72, 1.05, y / h) - 0.30 * soft(0.09, 0, x / w), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const [hi, lo] = own ? [own, own.map((v) => v * 0.26)] : gold ? [GOLD, BROWN] : [BONE, INK], vein = (x, y) => (gold ? 0 : 0.42 * soft(0.022, 0, Math.abs(noise(x / u / 46 + seed, y / u / 30) - 0.5)));
  const calm = (x) => soft(30, 14, Math.min(x, w - x) / u);   // 0 behind the words, 1 at the two ends
  n.style.setProperty('--face', shot((x, y, d) => { const e = calm(x), l = 1.12 + (light(x, y) - 1.12) * (0.25 + 0.75 * e) - vein(x, y) * e - 0.18 * e * soft(0.6, 0.8, noise(x / u / 9, y / u / 9 + seed)), t = soft(-0.09, 0.09, l - grain(x, y) * 0.98 - 0.02); let c = mix(lo, hi, t); if (gold && d < 1.5) c = mix(BONE, c, 0.25); return c; }));
  n.style.setProperty('--core', shot((x, y) => mix(gold ? INK : BROWN, gold ? ROYAL : GOLD, grain(x, y) < 0.30 + 0.5 * soft(0.5, 0.66, y / h) ? 1 : 0)));   // the inside: darker under the upper half, like the cuts in the head
  n.style.setProperty('--one', shot((x, y) => mix(ROYAL, INK, grain(x, y) > 0.72 ? 0.55 : 0))); n.style.setProperty('--two', shot((x, y) => mix(GOLD, INK, grain(x, y) > 0.55 ? 0.62 : 0.18)));
}
// painted when it first has a size, and again when that changes
export function dress(root, unit) {
  const seen = new WeakMap(), look = new ResizeObserver((all) => { for (const { target: n } of all) { const k = Math.min(2, devicePixelRatio || 1), w = Math.round(n.offsetWidth * k), h = Math.round(n.offsetHeight * k); if (!w || !h || seen.get(n) === `${w} ${h}`) continue; seen.set(n, `${w} ${h}`); paint(n, w, h, Math.max(0.7, unit(n) * k), 7 + 23 * [...root.querySelectorAll('.btn')].indexOf(n)); } });
  for (const n of root.querySelectorAll('.btn')) look.observe(n);
}

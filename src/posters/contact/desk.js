// What you can use on the Contact page: the address, the three links and the form. Real buttons and real fields, held exactly on the poster. Their html is in markup.js.
import { pin, unpin, put } from '../lib/pin.js';
import T, { gmail } from './text.ts';
import '../lib/torn.css';
import './desk.css';
import { BOX, LOW } from './story.js';
import { label, jolt, dress } from './button.js';

const { direct, how } = T, el = document.getElementById('desk');
// it is written inside its poster, for the page without motion. Otherwise it lies over all of them
if (!document.documentElement.classList.contains('still')) document.querySelector('main').after(el);

const $ = (s) => el.querySelector(s), form = $('form'), note = $('.foot p'), send = $('.foot button'), boxes = [[$('.reach'), BOX.reach], [form, BOX.write]], signs = [...el.querySelectorAll('.sign')];
export const desk = { onLetter: null, onSend: null, out: null, over: -1 };
const root = document.documentElement, is = (name) => root.classList.contains(name), far = () => (is('turned') && is('desktop') ? +root.style.getPropertyValue('--far') : 1);   // far: see Posters.astro
dress(el, (n) => (is('writing') && form.contains(n) ? 1.05 : is('phone') && !is('still') ? (Math.min(innerHeight, innerWidth) / far() / 1200) * (form.contains(n) ? 1.5 : 1.35) : matchMedia('(max-aspect-ratio:85/100)').matches ? 1.05 : Math.min(innerWidth, innerHeight * 1.6) / 1920));
// On a phone the form gets up when you want to write in it, see desk.css. The first tap opens it and goes to the first field that is empty
const seen = () => el.style.setProperty('--seen', `${Math.round((visualViewport?.height ?? innerHeight) * (far() > 1 ? visualViewport?.scale ?? 1 / far() : 1))}px`), write = (on) => { if (on === is('writing') || (on && (!is('phone') || is('still')))) return; seen(); root.classList.toggle('writing', on); if (on) form.scrollTop = 0; else document.activeElement?.blur(); };
form.addEventListener('click', (e) => { if (is('writing') || !is('phone') || is('still')) return; e.preventDefault(); e.stopPropagation(); write(true); [...form.querySelectorAll('label :is(input,textarea)')].find((n) => !n.value)?.focus({ preventScroll: true }); });
form.addEventListener('focusin', () => write(true)); $('.back').addEventListener('click', (e) => { e.stopPropagation(); write(false); }); form.addEventListener('keydown', (e) => { if (e.key === 'Escape') write(false); }); visualViewport?.addEventListener('resize', seen);
// on a phone the form follows after the picture: the names behind it step back when it arrives
new IntersectionObserver(([e]) => el.classList.toggle('past', e.boundingClientRect.top < innerHeight * 0.6), { rootMargin: '0px 0px -40% 0px' }).observe(form);
signs.forEach((n, i) => { for (const [on, off] of [['pointerenter', 'pointerleave'], ['focus', 'blur']]) { n.addEventListener(on, () => { desk.over = i; }); n.addEventListener(off, () => { if (desk.over === i) desk.over = -1; }); } });

for (const b of el.querySelectorAll('.btn')) b.addEventListener('click', () => jolt(b));
for (const b of el.querySelectorAll('.copy')) b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(T.email); }
  catch { const a = document.createElement('textarea'); a.value = T.email; a.style.cssText = 'position:fixed;opacity:0'; el.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); b.focus(); if (!ok) { label(b, T.email, true); return; } }
  label(b, T.copied); desk.onLetter?.('O'); desk.onLetter?.('K'); clearTimeout(b.wait); b.wait = setTimeout(() => { label(b, T.copy); jolt(b); }, 2000);   // and the stone says OK
});
form.addEventListener('input', (e) => { const c = e.data?.at(-1); if (c) desk.onLetter?.(c); });
const say = (text, address) => { note.className = 'said'; note.textContent = text; if (address) { const a = document.createElement('a'); a.href = gmail(); a.target = '_blank'; a.rel = 'noopener'; a.textContent = T.email; note.append(' ', a, '.'); } };
form.addEventListener('submit', async (e) => {
  e.preventDefault(); const data = new FormData(form), get = (n) => String(data.get(n) ?? '').trim(), name = get('name'), subject = get('su') || `Hello from ${name}`, message = get('body');
  if (!direct) { desk.onSend?.(message); say(how.sent, true); window.open(gmail(subject, `${message}\n\n— ${name}`), '_blank', 'noopener'); return; }
  if (data.get('botcheck')) { form.reset(); say(how.sent); return; }
  send.disabled = true; label(send, T.sending);
  try {
    const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ access_key: T.key, subject: `Portfolio: ${subject}`, from_name: `${name} via the portfolio`, name, email: get('email'), building: get('su'), message }) });
    if (!r.ok || !(await r.json().catch(() => ({}))).success) throw new Error('not sent'); form.reset(); say(how.sent); desk.onSend?.(message);
  } catch { say(how.failed, true); } finally { send.disabled = false; label(send, T.send); }
});

// ---- where everything is. On a phone the boxes are on a sheet of their own, after the picture
export function hold(ctx, z, seen) { for (const [n, [x, y]] of boxes) if (ctx.tall) unpin(n); else pin(n, ctx, x, is('phone') ? LOW[0] : y, z, seen); }
// the line in a gap of the stone: x of its left end, y of its middle, z above the page. The name on the left, the rest on the right
export function sign(i, ctx, x, y, z, seen) { const n = signs[i]; pin(n, ctx, x, y - (ctx.tall ? 34 : 60), z, seen); put(n, 'pointerEvents', seen > 0.6 ? 'auto' : 'none'); }
// the page without motion: the boxes belong to the picture, wherever on the page that is
export function still() { write(false); for (const [n] of boxes) unpin(n); for (const n of signs) unpin(n); document.getElementById('contact').append(el); }

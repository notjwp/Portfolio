// The html of the Contact page. It is written into the page when the site is built, so the address, the links and the form are there before any code runs. desk.js makes it work.
// Without any code the form opens Gmail by itself: su and body are the names Gmail knows. Never a mailto: link: that opens Outlook on many computers. The address is a Gmail link, and so is the form as long as there is no key for sending (contactFormKey in src/data/site.ts).
import T, { gmail } from './text.ts';
import { BOX, strokes } from './story.js';
import { button } from './button.js';

const { direct, how } = T, P = T.placeholders, esc = (s) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const field = (name, label, hint, more = '', cls = '') => `<label class="${cls}"><span>${esc(label)}</span><input name="${name}" placeholder="${esc(hint)}" ${more}></label>`;
// between a link and its note: the name in Morse code, over and over
const wire = (n) => { const [list, long] = strokes(n.toUpperCase(), 0.16), w = (long + 16).toFixed(1); return `--w:${w};background-image:url(&quot;data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} 4' preserveAspectRatio='none'><path fill='none' stroke='#f0b93a' stroke-width='1.9' stroke-linecap='round' d='${list.map(([s, l]) => `M${(s + 2).toFixed(1)} 2h${(l + 0.01).toFixed(2)}`).join('')}'/></svg>`).replaceAll("'", '%27')}&quot;)`; };
const size = ([x, y, w, h]) => `--x:${x};--y:${y};--w:${w};--h:${h}`;
export const markup = `<h2 class="sr">${esc(T.title)}</h2><p class="sr">${esc(T.sub)}</p>
  <section class="box reach" style="${size(BOX.reach)}"><header><a class="mail" href="${esc(gmail())}" target="_blank" rel="noopener">${esc(T.email)}</a>${button('button', 'copy', T.copy, 'type="button"')}</header>
    <ul>${T.links.map(([n, u, s]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}<i style="${wire(n)}"></i><small>${esc(s)}</small></a></li>`).join('')}</ul></section>
  <form class="box write${direct ? ' direct' : ''}" id="write" style="${size(BOX.write)}"${direct ? '' : ' action="https://mail.google.com/mail/" target="_blank"'}>
    ${direct ? '' : Object.entries({ view: 'cm', fs: 1, to: T.email }).map(([n, v]) => `<input type="hidden" name="${n}" value="${esc(String(v))}">`).join('')}
    ${field('name', T.fields.name, P.name, 'autocomplete="name" enterkeyhint="next" required')}${direct ? field('email', T.fields.email, P.email, 'type="email" autocomplete="email" inputmode="email" enterkeyhint="next" required') : ''}${field('su', T.fields.subject, P.subject, 'enterkeyhint="next"')}
    <label class="wide"><span>${esc(T.fields.message)}</span><textarea name="body" required placeholder="${esc(P.message)}"></textarea></label>
    <input class="trap" type="checkbox" name="botcheck" tabindex="-1" autocomplete="off" aria-hidden="true">
    <div class="foot">${button('button', 'gold', T.send, 'type="submit"')}${button('button', 'back', T.back, 'type="button"')}<p role="status">${esc(how.note)}</p></div></form>
  ${[['Email', gmail(), T.email], ...T.links].map(([n, u, s]) => `<a class="sign" href="${esc(u)}" target="_blank" rel="noopener"><b>${esc(n)}</b><small>${esc(s)}</small></a>`).join('')}`;

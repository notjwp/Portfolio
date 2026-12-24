import { copy } from '../../data/copy';
import { site } from '../../data/site';
import { entered } from './enter';
import { finePointer, gsap, onVelocity, reduced, ScrollTrigger } from './scroll';
import { clockAt, statusAt } from './status';

const root = document.documentElement;

/* ─── Status card ────────────────────────────────────────────────────────── */

export function initStatus(): void {
  const el = document.querySelector<HTMLElement>('[data-status]');
  if (!el) return;
  const cards = [...el.querySelectorAll<HTMLElement>('[data-status-card]')];
  const refresh = () => {
    const now = new Date();
    const s = statusAt(now, copy.status.schedule, site.timezone);
    el.querySelector('[data-live="status"]')!.textContent = `${site.name} ${s.verb}`;
    el.querySelector('[data-live-kicker]')!.textContent = s.until;
    el.querySelector('[data-live="clock"]')!.textContent =
      `${clockAt(now, site.timezone)} ${site.timezoneLabel}`;
  };
  refresh();
  window.setInterval(refresh, 30_000);

  // The card is fixed bottom-left, right where the footer name starts and
  // over the left edge of forms on a phone. It tucks fully away while the
  // footer name or anything marked `data-status-avoid` is on screen.
  const avoid = document.querySelectorAll('.ftr__name, [data-status-avoid]');
  if (avoid.length) {
    const visible = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target);
          else visible.delete(entry.target);
        }
        el.classList.toggle('is-tucked', visible.size > 0);
      },
      { threshold: 0.2 },
    );
    avoid.forEach((target) => io.observe(target));
  }

  let offset = 0;
  el.addEventListener('click', () => {
    offset = (offset + 1) % cards.length;
    cards.forEach((c, i) => {
      const pos = (i - offset + cards.length) % cards.length;
      c.style.setProperty('--pos', String(pos));
    });
  });
}

/* ─── Cursor ─────────────────────────────────────────────────────────────── */

export function initCursor(): void {
  const el = document.querySelector<HTMLElement>('[data-cursor-root]');
  const inv = document.querySelector<HTMLElement>('[data-cursor-inv]');
  if (!el || !inv || !finePointer) return;
  const tag = el.querySelector<HTMLElement>('[data-cursor-tag]')!;
  const layers = [el, inv];
  const toggle = (cls: string, on: boolean) => layers.forEach((l) => l.classList.toggle(cls, on));
  // No easing at all: the real pointer is hidden, so this disc IS the pointer.
  // Any follow time (it used to glide for 0.1 s) is felt as input lag, however
  // high the frame rate. Both layers move together.
  const x = gsap.quickSetter(layers, 'x', 'px') as (v: number) => void;
  const y = gsap.quickSetter(layers, 'y', 'px') as (v: number) => void;
  let shown = false;

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      if (!shown) {
        gsap.set(layers, { x: e.clientX, y: e.clientY });
        root.classList.add('has-cursor');
        shown = true;
      }
      x(e.clientX);
      y(e.clientY);
    },
    { passive: true },
  );

  document.addEventListener('pointerover', (e) => {
    const t = e.target as HTMLElement;
    const labelled = t.closest<HTMLElement>('[data-cursor-label]');
    const hide = t.closest('[data-cursor="hide"]');
    const interactive = t.closest('a, button, [role="button"], [data-draggable]');
    // This runs for every element crossed; rewriting the same text would lay
    // out and repaint the tag each time.
    const label = labelled?.dataset.cursorLabel ?? '';
    if (labelled && tag.textContent !== label) tag.textContent = label;
    toggle('is-tag', Boolean(labelled));
    toggle('is-hidden', Boolean(hide) && !labelled);
    toggle('is-hover', Boolean(interactive) && !hide && !labelled);
  });

  window.addEventListener('pointerdown', () => toggle('is-down', true));
  window.addEventListener('pointerup', () => toggle('is-down', false));

  document.documentElement.addEventListener('pointerleave', () => {
    root.classList.remove('has-cursor');
    shown = false;
  });
}

/* ─── Fast-scroll toasts ─────────────────────────────────────────────────── */

export function initToasts(): void {
  const el = document.querySelector<HTMLElement>('[data-toast]');
  if (!el) return;
  const title = el.querySelector<HTMLElement>('[data-toast-title]')!;
  const text = el.querySelector<HTMLElement>('[data-toast-text]')!;
  let shownCount = 0;
  let lastShown = -Infinity;
  let hideTimer = 0;
  let dismissed = 0;

  const hide = () => {
    el.classList.remove('is-in');
    window.setTimeout(() => {
      if (!el.classList.contains('is-in')) el.hidden = true;
    }, 400);
  };

  const show = () => {
    const t = copy.toasts[Math.min(shownCount, copy.toasts.length - 1)];
    title.textContent = t.title;
    text.textContent = t.body;
    shownCount++;
    lastShown = performance.now();
    el.hidden = false;
    requestAnimationFrame(() => el.classList.add('is-in'));
    window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(hide, 3600);
  };

  el.querySelector('[data-toast-close]')!.addEventListener('click', () => {
    dismissed++;
    hide();
  });

  // Lenis reports smoothed velocity; native scroll reports raw deltas, which
  // spike higher, so the bar is set per source.
  // A sustained fling, not a single jump: anchor links and scrollTo calls
  // produce one huge reading and must not set the heckler off.
  const limit = reduced ? 240 : 80;
  let streak = 0;
  onVelocity((v) => {
    streak = Math.abs(v) >= limit ? streak + 1 : 0;
    if (streak < 5) return;
    if (dismissed >= 2 || root.classList.contains('menu-open')) return;
    if (performance.now() - lastShown < 7000) return;
    streak = 0;
    show();
  });
}

/* ─── Word-by-word reveal ────────────────────────────────────────────────── */

/** Wraps every word under `el` in span.w, keeping any element structure. */
export function splitWords(el: HTMLElement): HTMLElement[] {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const node of nodes) {
    const parts = (node.textContent ?? '').split(/(\s+)/);
    const frag = document.createDocumentFragment();
    for (const part of parts) {
      if (!part) continue;
      if (/^\s+$/.test(part)) frag.append(' ');
      else {
        const s = document.createElement('span');
        s.className = 'w';
        s.textContent = part;
        frag.append(s);
      }
    }
    node.replaceWith(frag);
  }
  return [...el.querySelectorAll<HTMLElement>('.w')];
}

export function initReveals(): void {
  document.querySelectorAll<HTMLElement>('.reveal-words').forEach((el) => {
    const words = splitWords(el);
    if (reduced) {
      words.forEach((w) => w.classList.add('on'));
      return;
    }
    // A heading already on screen at load (a page title) lights up on its
    // own after the loader; everything further down waits for the scroll.
    if (el.getBoundingClientRect().top < window.innerHeight * 0.6) {
      entered.then(() =>
        words.forEach((w, i) => window.setTimeout(() => w.classList.add('on'), 250 + i * 70)),
      );
      return;
    }
    ScrollTrigger.create({
      trigger: el,
      // clamp() keeps a heading near the page end from needing scroll
      // that does not exist, so the footer line always finishes lighting.
      start: 'clamp(top 85%)',
      end: 'clamp(bottom 45%)',
      onUpdate: (self) => {
        const lit = Math.round(self.progress * words.length);
        words.forEach((w, i) => w.classList.toggle('on', i < lit));
      },
    });
  });
}

/* ─── Fit text to its container width ────────────────────────────────────── */

export function initFit(): void {
  const els = [...document.querySelectorAll<HTMLElement>('[data-fit]')];
  if (!els.length) return;
  const fit = () =>
    els.forEach((el) => {
      const parent = el.parentElement!;
      const cs = getComputedStyle(parent);
      const width = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      el.style.fontSize = '100px';
      const natural = el.scrollWidth;
      if (natural > 0) el.style.fontSize = `${(100 * width) / natural}px`;
    });
  fit();
  document.fonts.ready.then(() => {
    fit();
    ScrollTrigger.refresh();
  });
  let t = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(t);
    t = window.setTimeout(fit, 120);
  });
}

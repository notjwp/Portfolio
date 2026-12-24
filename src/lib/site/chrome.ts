import { startScroll, stopScroll } from './scroll';
import { warmUp } from './warm';

const root = document.documentElement;

/* ─── Loader ─────────────────────────────────────────────────────────────── */

export function initLoader(): void {
  const el = document.querySelector<HTMLElement>('.ldr[data-loader]');
  if (!el || root.classList.contains('skip-loader')) {
    window.setTimeout(warmUp(), 800);
    return;
  }

  const count = el.querySelector<HTMLElement>('[data-loader-count]')!;
  stopScroll();

  // The page sits fully rendered behind the loader; until Enter, keyboard and
  // screen-reader users must not be able to wander into it unseen.
  const behind = [...document.body.children].filter(
    (c): c is HTMLElement => c instanceof HTMLElement && c !== el,
  );
  behind.forEach((c) => (c.inert = true));
  const coolDown = warmUp();

  const duration = 1200;
  const start = performance.now();
  let fontsReady = false;
  document.fonts.ready.then(() => (fontsReady = true));

  // No Enter button: a visitor should never have to click to see the site.
  // A click or key press only hurries the count; it still waits for fonts.
  let hurry = false;
  const skip = () => (hurry = true);
  window.addEventListener('pointerdown', skip);
  window.addEventListener('keydown', skip);

  let done = false;
  const enter = () => {
    if (done) return;
    done = true;
    window.removeEventListener('pointerdown', skip);
    window.removeEventListener('keydown', skip);
    try {
      sessionStorage.setItem('entered', '1');
    } catch {
      /* private mode: the loader simply shows again next page */
    }
    coolDown();
    behind.forEach((c) => (c.inert = false));
    el.classList.add('is-out');
    startScroll();
    window.dispatchEvent(new CustomEvent('site:enter'));
    window.setTimeout(() => root.classList.add('skip-loader'), 950);
  };

  const tick = (now: number) => {
    const t = hurry ? 1 : Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    // Hold at 99 until the display face has arrived, so the page behind is
    // never revealed in a fallback font.
    const n = Math.min(fontsReady ? 100 : 99, Math.round(eased * 100));
    count.textContent = String(n);
    if (n < 100) requestAnimationFrame(tick);
    // A short beat on 100 so the number registers before the wipe.
    else window.setTimeout(enter, hurry ? 0 : 250);
  };
  requestAnimationFrame(tick);
}

/* ─── Theme ──────────────────────────────────────────────────────────────── */

export function initTheme(): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const apply = (t: string) => {
    root.dataset.theme = t;
    meta?.setAttribute('content', t === 'light' ? '#f2f2ef' : '#000000');
  };
  apply(root.dataset.theme ?? 'dark');

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const next = root.dataset.theme === 'light' ? 'dark' : 'light';
      apply(next);
      try {
        localStorage.setItem('theme', next);
      } catch {
        /* not persisted, still applied */
      }
    }),
  );
}

/* ─── Header: hides on the way down, returns on the way up ──────────────── */

export function initHeader(): void {
  const hdr = document.querySelector<HTMLElement>('[data-header]');
  if (!hdr) return;
  let last = window.scrollY;
  const update = (y: number) => {
    if (root.classList.contains('menu-open')) return;
    const down = y > last;
    hdr.classList.toggle('is-hidden', down && y > 160);
    last = y;
  };
  // Lenis moves the real scroll position, so one native listener covers
  // smooth and plain scrolling alike.
  window.addEventListener('scroll', () => update(window.scrollY), { passive: true });
}

/* ─── Menu ───────────────────────────────────────────────────────────────── */

export function initMenu(): void {
  const btn = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  const menu = document.querySelector<HTMLElement>('[data-menu]');
  if (!btn || !menu) return;
  let closeTimer = 0;

  const open = () => {
    window.clearTimeout(closeTimer);
    menu.hidden = false;
    // Next frame, so the clip-path transition runs from the hidden state.
    requestAnimationFrame(() => root.classList.add('menu-open'));
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-label', 'Close menu');
    stopScroll();
    menu.querySelector<HTMLElement>('a')?.focus({ preventScroll: true });
  };

  const close = (focusButton = true) => {
    root.classList.remove('menu-open');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Open menu');
    startScroll();
    closeTimer = window.setTimeout(() => (menu.hidden = true), 700);
    if (focusButton) btn.focus({ preventScroll: true });
  };

  btn.addEventListener('click', () =>
    root.classList.contains('menu-open') ? close() : open(),
  );
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.classList.contains('menu-open')) close();
  });
  menu.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a')) close(false);
  });
}

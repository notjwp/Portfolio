/**
 * Draws a page's heaviest pieces once, out of sight, while the loader is up.
 *
 * The first time a browser draws a new kind of content it compiles GPU
 * pipelines for it, and nothing else reaches the screen meanwhile. The
 * project stages and the receipt wait off-screen, undrawn, so that used to
 * happen mid-scroll: about a second of freezes on a first visit, none on the
 * way back up. Drawing copies behind the loader pays the cost where the
 * visitor sees only a counter.
 *
 * Runs once per page and session, with or without the loader: someone who
 * opens a project link first reaches the home page with it already behind them.
 *
 * Returns a function that removes the copies.
 */
export function warmUp(): () => void {
  const pieces = document.querySelectorAll<HTMLElement>('[data-stage], [data-receipt], [data-warm]');
  if (!pieces.length) return () => undefined;
  try {
    const key = `warmed:${window.location.pathname}`;
    if (sessionStorage.getItem(key)) return () => undefined;
    sessionStorage.setItem(key, '1');
  } catch {
    /* private mode: warm up again, it only costs a moment */
  }

  const box = document.createElement('div');
  box.inert = true;
  box.setAttribute('aria-hidden', 'true');
  // Below the loader, above the page. Not opacity 0 or display: none, which
  // the browser would skip drawing.
  box.style.cssText =
    'position:fixed;inset:0;z-index:150;overflow:hidden;opacity:0.01;pointer-events:none;contain:strict';

  for (const piece of pieces) {
    const copy = piece.cloneNode(true) as HTMLElement;
    // The showcase opens through a rounded edge, and each preview shrinks as
    // the next one arrives. Both are drawn differently from the plain piece.
    if (piece.matches('[data-stage]')) {
      copy.style.clipPath = 'inset(14% 9% 0% 9% round 32px)';
      const small = piece.cloneNode(true) as HTMLElement;
      small.querySelector<HTMLElement>('.st__mock')?.style.setProperty('scale', '0.95');
      box.append(small);
      clean(small);
    }
    // All at the top left, at real size: only what is on screen gets drawn.
    if (piece.matches('[data-warm]')) {
      copy.style.cssText += `;position:absolute;left:0;top:0;width:${piece.offsetWidth}px`;
    }
    clean(copy);
    box.append(copy);
  }
  document.body.append(box);
  return () => box.remove();
}

/** Makes a copy inert and undoes where the scroll animation parked it. */
function clean(copy: HTMLElement): void {
  for (const el of [copy, ...copy.querySelectorAll<HTMLElement>('*')]) {
    el.removeAttribute('id');
    if (el.matches('[data-layer], [data-word], [data-receipt]')) {
      el.style.transform = 'none';
      el.style.opacity = '1';
      el.style.visibility = 'visible';
    }
    // Script hooks belong to the originals.
    for (const { name } of [...el.attributes]) {
      if (name.startsWith('data-') && !name.startsWith('data-astro')) el.removeAttribute(name);
    }
  }
}

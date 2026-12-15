import { gsap, reduced } from '../site/scroll';
import { isOverTarget, scatter } from './drop';

interface Item {
  id: string;
  el: HTMLButtonElement;
  cell: HTMLElement;
  target: HTMLElement;
  home: HTMLElement;
  placed: boolean;
}

export function initStickers(): void {
  const grid = document.querySelector<HTMLElement>('[data-sticker-grid]');
  if (!grid) return;

  const cells = [...grid.querySelectorAll<HTMLElement>('[data-cell]')];
  const els = [...grid.querySelectorAll<HTMLButtonElement>('[data-sticker]')];
  const start = scatter(cells.length);

  const items: Item[] = els.map((el, i) => {
    const id = el.dataset.sticker!;
    const cell = grid.querySelector<HTMLElement>(`[data-cell="${id}"]`)!;
    return {
      id,
      el,
      cell,
      target: cell.querySelector<HTMLElement>('[data-target]')!,
      home: cells[start[i]],
      placed: false,
    };
  });

  /** Top-left of `el` such that its centre sits at (cx, cy) in grid space,
   *  kept inside the grid: on a 320px phone a sticker is wider than its
   *  cell and would otherwise hang off the page edge. */
  const placeAt = (el: HTMLElement, cx: number, cy: number) => {
    const max = Math.max(0, grid.clientWidth - el.offsetWidth - 4);
    return {
      x: Math.min(max, Math.max(4, cx - el.offsetWidth / 2)),
      y: cy - el.offsetHeight / 2,
    };
  };

  const gridBox = () => grid.getBoundingClientRect();

  const centreOf = (node: HTMLElement) => {
    const g = gridBox();
    const r = node.getBoundingClientRect();
    return { x: r.left - g.left + r.width / 2, y: r.top - g.top + r.height / 2 };
  };

  /** Strangers sit in the lower part of the cell they start in. */
  const layoutLoose = () => {
    const g = gridBox();
    for (const it of items) {
      if (it.placed || it.el.classList.contains('is-moved')) continue;
      const r = it.home.getBoundingClientRect();
      const { x, y } = placeAt(it.el, r.left - g.left + r.width / 2, r.top - g.top + r.height * 0.74);
      gsap.set(it.el, { x, y });
    }
    for (const it of items) {
      if (!it.placed) continue;
      const c = it.cell.getBoundingClientRect();
      const { x, y } = placeAt(it.el, c.left - g.left + it.el.offsetWidth * 0.36 + 20, c.top - g.top + it.el.offsetHeight * 0.36 + 20);
      gsap.set(it.el, { x, y });
    }
  };

  // Targets sit a little above centre so the stranger below has room.
  for (const it of items) gsap.set(it.target, { yPercent: -60 });

  layoutLoose();
  document.fonts.ready.then(layoutLoose);
  let rt = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(rt);
    rt = window.setTimeout(layoutLoose, 150);
  });

  const drop = (it: Item, animate = true) => {
    it.placed = true;
    it.el.classList.add('is-placed');
    it.el.setAttribute('aria-label', `${it.el.getAttribute('aria-label')!.replace('Place the ', '')} placed`);
    it.el.setAttribute('aria-disabled', 'true');

    const t = centreOf(it.target);
    const g = gridBox();
    const c = it.cell.getBoundingClientRect();
    const dock = placeAt(
      it.el,
      c.left - g.left + it.el.offsetWidth * 0.36 + 20,
      c.top - g.top + it.el.offsetHeight * 0.36 + 20,
    );
    const onTarget = placeAt(it.el, t.x, t.y);
    const d = animate && !reduced ? 1 : 0;

    gsap
      .timeline()
      .to(it.el, { x: onTarget.x, y: onTarget.y, rotation: 0, duration: 0.35 * d, ease: 'power3.out' })
      .to(it.el, { scale: 0.9, duration: 0.12 * d, ease: 'power2.in' })
      .add(() => it.cell.classList.add('is-done'))
      .to(it.el, {
        x: dock.x,
        y: dock.y,
        scale: 0.72,
        rotation: -6,
        duration: 0.7 * d,
        ease: 'expo.out',
      });
  };

  const tilt = (el: HTMLElement) => parseFloat(getComputedStyle(el).getPropertyValue('--tilt')) || 0;
  for (const it of items) gsap.set(it.el, { rotation: tilt(it.el) });

  for (const it of items) {
    let sx = 0;
    let sy = 0;
    let ox = 0;
    let oy = 0;
    let moved = false;
    let dragging = false;

    it.el.addEventListener('pointerdown', (e) => {
      if (it.placed || e.button > 0) return;
      dragging = true;
      moved = false;
      it.el.setPointerCapture(e.pointerId);
      sx = e.clientX;
      sy = e.clientY;
      ox = Number(gsap.getProperty(it.el, 'x'));
      oy = Number(gsap.getProperty(it.el, 'y'));
      it.el.classList.add('is-dragging');
      gsap.to(it.el, { scale: 1.08, rotation: 0, duration: 0.25, ease: 'power2.out' });
    });

    it.el.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - sx;
      const dy = e.clientY - sy;
      if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
      gsap.set(it.el, { x: ox + dx, y: oy + dy });
      it.target.classList.toggle(
        'is-hot',
        isOverTarget(it.el.getBoundingClientRect(), it.target.getBoundingClientRect()),
      );
    });

    const end = () => {
      if (!dragging) return;
      dragging = false;
      it.el.classList.remove('is-dragging');
      it.target.classList.remove('is-hot');
      if (!moved) return; // a plain press is handled by click
      it.el.classList.add('is-moved');
      if (isOverTarget(it.el.getBoundingClientRect(), it.target.getBoundingClientRect())) drop(it);
      else gsap.to(it.el, { scale: 1, rotation: tilt(it.el), duration: 0.4, ease: 'back.out(2)' });
    };
    it.el.addEventListener('pointerup', end);
    it.el.addEventListener('pointercancel', end);

    // Keyboard, or a press without a drag: fly to the outline.
    it.el.addEventListener('click', () => {
      if (it.placed || moved) {
        moved = false;
        return;
      }
      drop(it);
    });
  }
}

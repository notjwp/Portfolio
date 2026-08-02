/**
 * Crosshair cursor with a live readout.
 *
 * `mix-blend-mode: difference` means it inverts itself against whatever it
 * crosses — in a palette with no accent colour, this is the closest thing the
 * site has to a highlight, and it costs no theme logic at all.
 *
 * The crosshair tracks the pointer exactly (a lagging crosshair reads as
 * broken precision) while the readout eases behind it, which is what makes the
 * pair feel weighted rather than glued on.
 */
const root = document.documentElement;
const cursor = document.querySelector<HTMLElement>('[data-cursor-root]');

const fine = window.matchMedia('(pointer: fine)');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

if (cursor) {
  const cross = cursor.querySelector<HTMLElement>('[data-cursor-cross]');
  const readout = cursor.querySelector<HTMLElement>('[data-cursor-readout]');

  let raf = 0;
  let active = false;

  const target = { x: 0, y: 0 };
  const eased = { x: 0, y: 0 };
  let label = '';

  function frame(): void {
    eased.x += (target.x - eased.x) * 0.18;
    eased.y += (target.y - eased.y) * 0.18;

    if (cross) cross.style.transform = `translate3d(${target.x}px, ${target.y}px, 0)`;
    if (readout) readout.style.transform = `translate3d(${eased.x}px, ${eased.y}px, 0)`;

    raf = requestAnimationFrame(frame);
  }

  function setLabel(next: string): void {
    if (next === label || !readout) return;
    label = next;
    readout.textContent = next;
  }

  function onMove(e: PointerEvent): void {
    target.x = e.clientX;
    target.y = e.clientY;

    if (!active) {
      active = true;
      // Jump rather than ease in from 0,0 — otherwise the readout flies in
      // across the whole viewport the first time the pointer appears.
      eased.x = target.x;
      eased.y = target.y;
      root.setAttribute('data-cursor-on', '');
      raf = requestAnimationFrame(frame);
    }

    const hit = (e.target as Element | null)?.closest?.('[data-cursor]');
    setLabel(hit?.getAttribute('data-cursor') ?? `${Math.round(e.clientX)},${Math.round(e.clientY)}`);
  }

  function teardown(): void {
    cancelAnimationFrame(raf);
    active = false;
    root.removeAttribute('data-cursor-on');
  }

  function enable(): void {
    // Never hide the native cursor for someone who cannot see the replacement:
    // touch users have no pointer, and reduced-motion users get no rAF loop.
    if (!fine.matches || reduced.matches) {
      teardown();
      return;
    }
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', teardown);
  }

  enable();
  fine.addEventListener('change', enable);
  reduced.addEventListener('change', enable);
}

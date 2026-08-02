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
  const disc = cursor.querySelector<HTMLElement>('[data-cursor-disc]');
  const readout = cursor.querySelector<HTMLElement>('[data-cursor-readout]');

  let raf = 0;
  let active = false;

  const target = { x: 0, y: 0 };
  const eased = { x: 0, y: 0 };
  let label = '';

  function frame(): void {
    eased.x += (target.x - eased.x) * 0.18;
    eased.y += (target.y - eased.y) * 0.18;

    // The disc tracks exactly; only the label eases. A large disc lagging
    // behind the pointer reads as broken input rather than as weight.
    if (disc) disc.style.transform = `translate3d(${target.x}px, ${target.y}px, 0)`;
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

    /**
     * Over plain content the readout is empty — no coordinates. The live x,y
     * competed with the disc for attention and said nothing actionable; a
     * label only appears when there is actually something to do.
     */
    const hit = (e.target as Element | null)?.closest?.('[data-cursor]');
    setLabel(hit?.getAttribute('data-cursor') ?? '');
    root.toggleAttribute('data-cursor-over', hit !== null && hit !== undefined);
  }

  function teardown(): void {
    cancelAnimationFrame(raf);
    active = false;
    root.removeAttribute('data-cursor-on');
    // Otherwise the disc stays stuck at its enlarged size if the pointer
    // leaves the window while over a link.
    root.removeAttribute('data-cursor-over');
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

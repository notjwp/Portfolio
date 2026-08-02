/**
 * Magnetic links — elements lean toward the cursor while it is near them.
 *
 * One delegated `pointermove` listener on the document, rAF-coalesced, rather
 * than a listener per element. The easing itself is a CSS transition on the
 * element, so there is no animation loop here at all: this module only writes
 * two custom properties.
 */
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = window.matchMedia('(pointer: coarse)').matches;

/**
 * A magnetic pull that only starts once the pointer is inside the element is
 * abrupt. Extending the hit area past the border makes the element appear to
 * reach out, which is the whole effect.
 */
const PADDING = 24;

if (!reduced && !coarse) {
  let queued = false;
  let latest: PointerEvent | null = null;
  let engaged: HTMLElement | null = null;

  function release(el: HTMLElement): void {
    el.style.removeProperty('--mx');
    el.style.removeProperty('--my');
  }

  function apply(): void {
    queued = false;
    const e = latest;
    if (!e) return;

    // Nearest magnet to the pointer, if the pointer is within its padded box.
    let hit: HTMLElement | null = null;
    for (const node of document.querySelectorAll<HTMLElement>('[data-magnetic]')) {
      const r = node.getBoundingClientRect();
      if (
        e.clientX >= r.left - PADDING &&
        e.clientX <= r.right + PADDING &&
        e.clientY >= r.top - PADDING &&
        e.clientY <= r.bottom + PADDING
      ) {
        hit = node;
        break;
      }
    }

    if (engaged && engaged !== hit) release(engaged);
    engaged = hit;
    if (!hit) return;

    const r = hit.getBoundingClientRect();
    const strength = Number(hit.dataset.magneticStrength) || 0.35;
    const max = Number(hit.dataset.magneticMax) || 10;

    const dx = (e.clientX - (r.left + r.width / 2)) * strength;
    const dy = (e.clientY - (r.top + r.height / 2)) * strength;

    hit.style.setProperty('--mx', `${Math.max(-max, Math.min(max, dx)).toFixed(2)}px`);
    hit.style.setProperty('--my', `${Math.max(-max, Math.min(max, dy)).toFixed(2)}px`);
  }

  document.addEventListener(
    'pointermove',
    (e) => {
      latest = e;
      if (queued) return;
      queued = true;
      requestAnimationFrame(apply);
    },
    { passive: true },
  );

  // Leaving the window entirely never fires a final move inside any magnet,
  // so without this an element stays stuck at its last offset.
  document.addEventListener('pointerleave', () => {
    if (engaged) release(engaged);
    engaged = null;
  });
}

export {};

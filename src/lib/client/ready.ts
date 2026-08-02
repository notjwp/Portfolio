/**
 * The gate between the loading sequence and everything that animates.
 *
 * Without it, `reveal.ts` and `decode.ts` wire up at module load and run
 * *underneath* the loader — above-the-fold text finishes decoding before the
 * wipe ever uncovers it, so the site's signature effect is invisible on the one
 * section that most needs it.
 */
const FLAG = 'data-loaded';

/**
 * Runs `cb` once the loader has cleared — immediately if it already has.
 *
 * The attribute check is not redundant with the event: a module that loads
 * *after* the loader finished would otherwise wait forever for an event that
 * has already fired.
 */
export function onReady(cb: () => void): void {
  if (document.documentElement.hasAttribute(FLAG)) {
    cb();
    return;
  }
  window.addEventListener('jwp:loaded', () => cb(), { once: true });
}

/**
 * Called by the loader on every exit path — including the ones that skip the
 * animation entirely. Missing a single call leaves the page permanently
 * un-revealed, so treat this as a hard requirement rather than a nicety.
 */
export function markReady(): void {
  document.documentElement.setAttribute(FLAG, '');
  window.dispatchEvent(new CustomEvent('jwp:loaded'));
}

/**
 * Smooth scrolling.
 *
 * Lenis 1.3 runs its own rAF loop (`autoRaf`) and intercepts same-page anchor
 * clicks itself (`anchors`), so there is no loop to manage and the HUD nav
 * needs no custom handler.
 *
 * Lenis scrolls the real window, so native `scroll` events keep firing — it
 * internally suppresses only its *own* echo. `parallax.ts` is therefore
 * unaffected and keeps its single passive listener.
 */
/**
 * The instance is deliberately NOT exposed on `window`: Lenis already declares
 * a `window.lenis` of its own (a feature-detection object), and shadowing it
 * is a type conflict. Nothing needs the handle anyway now that `anchors`
 * handles nav internally — if something later does, give it a distinct name.
 */
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = window.matchMedia('(pointer: coarse)').matches;

/**
 * Touch already has native momentum that is very hard to improve on, and
 * emulating it is the usual source of "this site fights my thumb". Reduced
 * motion skips it for the obvious reason. In both cases the dynamic import
 * never runs, so Lenis is not even fetched.
 */
if (!reduced && !coarse) {
  void (async () => {
    const { default: Lenis } = await import('lenis');

    // Anchor targets must clear the fixed HUD. Read the token rather than
    // hardcoding: it drops from 44px to 40px below 640px.
    const hud =
      Number.parseInt(
        getComputedStyle(document.documentElement).getPropertyValue('--hud-h'),
        10,
      ) || 44;

    new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      syncTouch: false,
      autoRaf: true,
      anchors: { offset: -(hud + 12) },
    });
  })();
}

export {};

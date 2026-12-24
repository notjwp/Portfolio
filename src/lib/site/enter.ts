/**
 * Resolves once the visitor is past the loader: immediately on pages without
 * one (or on repeat views this session), otherwise when the loader finishes
 * its count and wipes away (it no longer waits for a click).
 *
 * MUSIC HOOK: `site:enter` is NOT a user gesture any more, so browsers will
 * block `audio.play()` there. When music is added, start it on the visitor's
 * first click or key press instead (or bring back an Enter button).
 */
export const entered: Promise<void> = new Promise((resolve) => {
  if (document.documentElement.classList.contains('skip-loader')) {
    resolve();
    return;
  }
  window.addEventListener('site:enter', () => resolve(), { once: true });
});

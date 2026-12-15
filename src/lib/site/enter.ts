/**
 * Resolves once the visitor is past the loader: immediately on pages without
 * one (or on repeat views this session), otherwise when Enter is clicked.
 *
 * MUSIC HOOK: Enter is a real user gesture, so this is where background audio
 * can start without being blocked by autoplay rules. Listen for `site:enter`
 * on window and call `audio.play()` there.
 */
export const entered: Promise<void> = new Promise((resolve) => {
  if (document.documentElement.classList.contains('skip-loader')) {
    resolve();
    return;
  }
  window.addEventListener('site:enter', () => resolve(), { once: true });
});

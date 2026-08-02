/**
 * Scroll-linked parallax for every `[data-parallax]` element.
 *
 * Replaces GSAP + ScrollTrigger, which cost ~60KB gzipped to drive one effect.
 * A passive scroll listener coalesced into a single rAF does the same job in
 * about twenty lines and ships nothing.
 *
 * Writes a `--parallax-y` custom property rather than touching `transform`
 * directly, so the component keeps ownership of its own transform stack.
 */
const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'));
const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (elements.length > 0 && !prefersReduced) {
  let queued = false;

  const update = () => {
    queued = false;
    const vh = window.innerHeight;

    for (const el of elements) {
      const rect = el.getBoundingClientRect();
      // Off screen: nothing to compute, and no stale value worth writing.
      if (rect.bottom < 0 || rect.top > vh) continue;

      const speed = Number(el.dataset.parallax) || 0.85;
      const centre = rect.top + rect.height / 2;

      // -1 when the element's centre sits at the bottom edge, +1 at the top.
      const progress = (vh / 2 - centre) / (vh / 2 + rect.height / 2);

      // Below 1, the element lags the page and appears to sit behind it.
      const drift = (1 - speed) * 100;
      el.style.setProperty('--parallax-y', `${(progress * drift).toFixed(2)}%`);
    }
  };

  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();
}

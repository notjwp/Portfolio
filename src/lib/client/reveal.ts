/**
 * Drives every `[data-reveal]` on the page from a single IntersectionObserver.
 *
 * Astro bundles and dedupes component `<script>` tags, so this module runs once
 * per page no matter how many components import it — which is why one shared
 * observer replaces the per-element observers the React version created.
 *
 * IMPORTANT: the observed element must never be visually clipped. Hiding it
 * with `clip-path` drives its visible area to zero, Chromium then reports an
 * intersection ratio of 0, the threshold is never met, and the element can
 * never reveal itself. Reveal hides an inner child instead — see Reveal.astro.
 */
import { onReady } from './ready';

const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.setAttribute('data-in', '');
      observer.unobserve(entry.target);
    }
  },
  { threshold: 0.2, rootMargin: '0px 0px -5% 0px' },
);

/**
 * Gated on the loader. Observing at module load would reveal everything above
 * the fold while the loader still covers it, so the wipe would uncover a page
 * whose entrance had already finished.
 */
onReady(() => {
  for (const el of document.querySelectorAll('[data-reveal]')) {
    observer.observe(el);
  }
});

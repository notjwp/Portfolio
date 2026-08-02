/**
 * Mirrors the active section's theme onto `<html>`.
 *
 * Each section already paints its own background, so this is not what makes
 * them visible — it is for the two places the sections cannot reach: the
 * overscroll area beyond the top and bottom of the document, and the ground the
 * fixed HUD and footer bar blend against.
 *
 * The switch is a hard cut with no transition. A fade here would soften every
 * section boundary in the site, which is the one thing the inversion rhythm
 * depends on.
 */
const sections = Array.from(document.querySelectorAll<HTMLElement>('main [data-theme]'));

if (sections.length > 0) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const theme = (entry.target as HTMLElement).dataset.theme;
        if (theme) document.documentElement.dataset.theme = theme;
      }
    },
    // A zero-height band across the viewport midpoint: a section becomes
    // "active" exactly as it crosses the centre of the screen.
    { rootMargin: '-50% 0px -50% 0px', threshold: 0 },
  );

  for (const section of sections) observer.observe(section);
}

export {};

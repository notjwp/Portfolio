/**
 * Motion constants, mirrored from the CSS custom properties in globals.css.
 *
 * The governing rule: entrances are slow and decelerating, feedback is
 * near-instant. Inverting that is what makes an interface feel cheap or laggy.
 *
 * Duplicating these in JS is deliberate — JS-driven motion (rAF loops, canvas
 * sketches) cannot read CSS variables without a layout read per frame. If you
 * change a value here, change it in globals.css too.
 */

/** Milliseconds. */
export const DUR = {
  instant: 120,
  fast: 200,
  base: 400,
  slow: 800,
  reveal: 1100,
} as const;

export const EASE = {
  outExpo: 'cubic-bezier(0.16, 1, 0.3, 1)',
  outQuart: 'cubic-bezier(0.25, 1, 0.5, 1)',
  hover: 'cubic-bezier(0.4, 0, 0.2, 1)',
} as const;

/**
 * Delay for the i-th item in a staggered sequence, capped so long lists do not
 * leave the last item waiting seconds to appear.
 */
export const stagger = (i: number, step = 50, max = 600): number => Math.min(i * step, max);

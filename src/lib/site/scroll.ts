import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/**
 * Smooth scrolling on wheel and trackpad only; touch keeps native momentum.
 * GSAP's ticker drives Lenis so ScrollTrigger and the scroll position update
 * in the same frame — otherwise pinned sections jitter.
 *
 * `lerp` is how fast the page catches up with the wheel. 0.12 took ~0.5 s to
 * settle after a flick, which felt heavy; 0.2 stays smooth but answers sooner.
 */
export const lenis: Lenis | null = reduced ? null : new Lenis({ autoRaf: false, lerp: 0.2 });

if (lenis) {
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

export function stopScroll(): void {
  lenis?.stop();
  document.documentElement.style.overflow = 'hidden';
}

export function startScroll(): void {
  lenis?.start();
  document.documentElement.style.overflow = '';
}

export function scrollToTop(): void {
  if (lenis) lenis.scrollTo(0, { immediate: true });
  else window.scrollTo(0, 0);
}

/** Scroll velocity in px per frame, from whichever source is active. */
export function onVelocity(fn: (v: number) => void): void {
  if (lenis) {
    lenis.on('scroll', (l: Lenis) => fn(l.velocity));
    return;
  }
  let last = window.scrollY;
  window.addEventListener(
    'scroll',
    () => {
      fn(window.scrollY - last);
      last = window.scrollY;
    },
    { passive: true },
  );
}

export { gsap, ScrollTrigger };

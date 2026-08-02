import { hashString, scrambleFrame } from '../scramble';

/** Textures, not games — 30fps halves the work with no perceptible difference. */
const FRAME_MS = 1000 / 30;

const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Runs one decode. Frames are written straight to the node's `textContent`;
 * the server already rendered the real string, so a visitor without JS — or
 * before this module loads — simply sees the finished text.
 */
function run(root: HTMLElement): void {
  const glyphs = root.querySelector<HTMLElement>('[data-decode-glyphs]');
  if (!glyphs) return;

  const text = root.dataset.decodeText ?? '';
  const delay = Number(root.dataset.decodeDelay ?? 0);
  const duration = Number(root.dataset.decodeDuration ?? 1100);
  const seed = hashString(text);

  let startAt = 0;
  let lastFrame = Number.NEGATIVE_INFINITY;

  glyphs.textContent = scrambleFrame(text, 0, seed);

  const tick = (now: number) => {
    if (startAt === 0) startAt = now + delay;

    if (now >= startAt && now - lastFrame >= FRAME_MS) {
      lastFrame = now;
      const p = (now - startAt) / duration;
      glyphs.textContent = scrambleFrame(text, p, seed);
      if (p >= 1) return; // resolved — stop scheduling
    }

    requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
}

const nodes = document.querySelectorAll<HTMLElement>('[data-decode]');

if (!prefersReduced) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        run(entry.target as HTMLElement);
      }
    },
    { threshold: 0.2 },
  );

  for (const node of nodes) {
    // `immediate` is for above-the-fold text, which the loader covers while it
    // decodes; everything else waits until it is actually on screen.
    if (node.dataset.decodeImmediate !== undefined) run(node);
    else observer.observe(node);
  }
}

/**
 * One lifecycle for every generative sketch. Sketches themselves are pure
 * drawing — everything awkward (DPR, resize, visibility, frame pacing, pointer,
 * theme colours, teardown) lives here exactly once.
 */

export interface SketchEnv {
  /** CSS pixels — sketches never deal in device pixels. */
  w: number;
  h: number;
  /** Seconds since mount, and since the previous frame. */
  t: number;
  dt: number;
  pointer: { x: number; y: number; active: boolean };
  /** Resolved from the section's theme, so sketches need no theme logic. */
  fg: string;
  bg: string;
}

export interface SketchInstance {
  /** Called on mount and on every resize. Rebuild geometry here. */
  resize(env: SketchEnv): void;
  draw(ctx: CanvasRenderingContext2D, env: SketchEnv): void;
}

export type SketchFactory = () => SketchInstance;

/** Textures, not games — 30fps halves the work with no perceptible difference. */
const FRAME_MS = 1000 / 30;

/** A settled, composed moment: what a reduced-motion visitor sees. */
const STILL_T = 4;

export function mountSketch(canvas: HTMLCanvasElement, factory: SketchFactory): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const sketch = factory();
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const env: SketchEnv = {
    w: 0,
    h: 0,
    t: 0,
    dt: 0,
    pointer: { x: -9999, y: -9999, active: false },
    fg: '#0f0f0f',
    bg: '#fdfdfd',
  };

  let raf = 0;
  let visible = false;
  let last = 0;
  let started = 0;

  function resize(): void {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    env.w = rect.width;
    env.h = rect.height;

    const styles = getComputedStyle(canvas);
    env.fg = styles.getPropertyValue('--fg').trim() || env.fg;
    env.bg = styles.getPropertyValue('--bg').trim() || env.bg;

    // Capped at 2: a 3x phone would otherwise pay 9x the fill rate for a
    // difference nobody can see.
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);

    sketch.resize(env);
    if (reduced || !visible) paintStill();
  }

  function paintStill(): void {
    if (!ctx) return;
    env.t = reduced ? STILL_T : env.t;
    env.dt = 0;
    sketch.draw(ctx, env);
  }

  function frame(now: number): void {
    if (!ctx) return;
    if (now - last >= FRAME_MS) {
      env.dt = last === 0 ? 0 : (now - last) / 1000;
      env.t = (now - started) / 1000;
      last = now;
      sketch.draw(ctx, env);
    }
    raf = requestAnimationFrame(frame);
  }

  function start(): void {
    if (raf !== 0 || reduced) return;
    started = performance.now() - env.t * 1000; // resume where it left off
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  function stop(): void {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  new ResizeObserver(resize).observe(canvas);

  /**
   * The loop only runs while the canvas is on screen. Three ambient sketches
   * animating off-screen would be the single biggest performance mistake
   * available in this build.
   */
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    },
    { threshold: 0 },
  ).observe(canvas);

  if (!reduced) {
    canvas.addEventListener(
      'pointermove',
      (e) => {
        const rect = canvas.getBoundingClientRect();
        env.pointer.x = e.clientX - rect.left;
        env.pointer.y = e.clientY - rect.top;
        env.pointer.active = true;
      },
      { passive: true },
    );
    canvas.addEventListener('pointerleave', () => {
      env.pointer.active = false;
    });
  }

  resize();
}

/** Deterministic PRNG — compositions must be identical on every reload. */
export function makeRandom(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 0x100000000;
  };
}

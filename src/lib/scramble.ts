/**
 * The site's signature effect: text arrives as noise and resolves into
 * language. It dramatises computation, which is the subject of the whole
 * portfolio — motion that argues the work's point rather than decorating it.
 *
 * Kept pure and frame-indexed (rather than stateful and time-stepped) so it is
 * deterministic, unit-testable, and safe to drive from a throttled rAF loop
 * that may drop frames.
 */

/**
 * The full block reads as "loading"; the token glyphs read as "code".
 *
 * The shaded blocks `▓▒░` were removed after seeing them render: Archivo has no
 * coverage for them, so they fall back to another font and draw as a literal
 * dotted grid that is both far wider than the target text and visually off-key
 * at display sizes. `█` survives because a solid rectangle looks like a solid
 * rectangle in every fallback.
 *
 * It is repeated to weight it: one block among twenty tokens would appear ~5%
 * of the time, which is too sparse to register as texture.
 */
const BLOCKS = '████';
/**
 * ASCII only, and exported for that reason.
 *
 * Anything drawing into a fixed monospace grid — the Sentinel sketch renders
 * Python at a measured cell width — must use this set rather than `GLYPHS`.
 * `█` is not guaranteed to exist in Departure Mono, and a fallback face with a
 * different advance width would pull the columns apart mid-line.
 */
export const ASCII_GLYPHS = '01<>/\\[]{}|=+-*#@$%&';
const GLYPHS = BLOCKS + ASCII_GLYPHS;

/**
 * Integer-only hash returning [0, 1). Deliberately avoids `Math.sin`, whose
 * results are not guaranteed identical across JS engines — this keeps the
 * effect reproducible and the tests stable everywhere.
 */
function mix(a: number, b: number): number {
  let x = (Math.imul(a, 0x9e3779b1) + Math.imul(b, 0x85ebca6b)) | 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/** FNV-1a. Turns a string into a stable seed so each label decodes its own way. */
export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Lock thresholds: a floor so nothing is legible at p=0, a ceiling below 1 so
 *  everything is legible at p=1, and a ramp that resolves in reading order. */
const LOCK_FLOOR = 0.04;
const LOCK_RAMP = 0.7;
const LOCK_JITTER = 0.22;

/** Glyph churn rate across the reveal. High enough that every rendered frame
 *  shows fresh noise at 30fps. */
const CHURN_STEPS = 60;

/**
 * One frame of a decode reveal.
 *
 * Each character has a fixed threshold derived from its index plus per-seed
 * jitter, so the string resolves left-to-right with a ragged edge and, once a
 * character locks, it never flickers back to noise. Whitespace never scrambles
 * — it is what keeps word shapes readable mid-decode.
 *
 * @param target   the final string
 * @param progress 0..1, clamped
 * @param seed     stable per-instance seed, usually `hashString(target)`
 */
export function scrambleFrame(target: string, progress: number, seed: number): string {
  const p = progress < 0 ? 0 : progress > 1 ? 1 : progress;
  const n = target.length;
  const step = Math.floor(p * CHURN_STEPS);
  let out = '';

  for (let i = 0; i < n; i++) {
    const ch = target[i];

    if (ch === ' ' || ch === '\n' || ch === '\t') {
      out += ch;
      continue;
    }

    const ramp = n > 1 ? i / (n - 1) : 0;
    const lockAt = LOCK_FLOOR + ramp * LOCK_RAMP + mix(seed, i) * LOCK_JITTER;

    if (p > lockAt) {
      out += ch;
      continue;
    }

    out += GLYPHS[Math.floor(mix(seed + 977, i * 31 + step) * GLYPHS.length)];
  }

  return out;
}

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const centre = (b: Box) => ({ x: b.left + b.width / 2, y: b.top + b.height / 2 });

/**
 * A drop counts when the sticker's centre lands within `tolerance` of the
 * target's half-size on both axes. Generous on purpose: fingers are blunt.
 */
export function isOverTarget(sticker: Box, target: Box, tolerance = 0.75): boolean {
  const a = centre(sticker);
  const b = centre(target);
  return (
    Math.abs(a.x - b.x) <= (target.width / 2) * tolerance &&
    Math.abs(a.y - b.y) <= (target.height / 2) * tolerance
  );
}

/**
 * Starting cell for each sticker: never its own, and spread so that every
 * cell holds exactly one stranger. A rotation by `shift` does both.
 */
export function scatter(count: number, shift = 2): number[] {
  if (count < 2) return Array.from({ length: count }, (_, i) => i);
  const s = ((shift % count) + count) % count || 1;
  return Array.from({ length: count }, (_, i) => (i + s) % count);
}

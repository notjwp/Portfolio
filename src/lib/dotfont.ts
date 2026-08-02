/**
 * A 5×7 bitmap font, hand-authored.
 *
 * Used for the footer wordmark and for the loading sequence, which resolves
 * its token grid into these same dots — sharing one glyph system is what makes
 * the loader feel authored rather than bolted on.
 *
 * Each entry is 7 rows; the low 5 bits of each row are the dots, most
 * significant bit leftmost. Coverage is deliberately partial: only the
 * characters the wordmark needs. `textToDots` blanks anything unknown rather
 * than throwing, so extending this is safe and additive.
 */
export const GLYPH_W = 5;
export const GLYPH_H = 7;
const GAP = 1;

export const FONT_5x7: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  N: [0x11, 0x19, 0x19, 0x15, 0x13, 0x13, 0x11],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  ' ': [0, 0, 0, 0, 0, 0, 0],
};

/**
 * Expand a string into a boolean dot grid, `true` meaning lit.
 * Returns `[row][column]`, 7 rows tall.
 */
export function textToDots(text: string): boolean[][] {
  const chars = [...text.toUpperCase()];
  const width = chars.length === 0 ? 0 : chars.length * (GLYPH_W + GAP) - GAP;
  const grid: boolean[][] = Array.from({ length: GLYPH_H }, () => Array<boolean>(width).fill(false));

  chars.forEach((ch, ci) => {
    const glyph = FONT_5x7[ch] ?? FONT_5x7[' '];
    for (let r = 0; r < GLYPH_H; r++) {
      for (let c = 0; c < GLYPH_W; c++) {
        if (glyph[r] & (1 << (GLYPH_W - 1 - c))) {
          grid[r][ci * (GLYPH_W + GAP) + c] = true;
        }
      }
    }
  });

  return grid;
}

import { describe, expect, it } from 'vitest';
import { FONT_5x7, GLYPH_H, GLYPH_W, textToDots } from './dotfont';

describe('textToDots', () => {
  it('produces exactly 7 rows', () => {
    expect(textToDots('JWP')).toHaveLength(GLYPH_H);
  });

  it('is 5 columns per glyph plus 1 column of spacing between', () => {
    expect(textToDots('JWP')[0]).toHaveLength(3 * (GLYPH_W + 1) - 1);
  });

  it('renders a space as an entirely empty block', () => {
    expect(textToDots(' ').every((row) => row.every((c) => c === false))).toBe(true);
  });

  it('covers every character used in the wordmark', () => {
    for (const ch of 'JEEVAN W PRAKASH') expect(FONT_5x7).toHaveProperty(ch);
  });

  it('degrades unknown characters to blanks rather than throwing', () => {
    const grid = textToDots('¿');
    expect(grid).toHaveLength(GLYPH_H);
    expect(grid.every((row) => row.every((c) => c === false))).toBe(true);
  });

  it('is case-insensitive', () => {
    expect(textToDots('jwp')).toEqual(textToDots('JWP'));
  });

  it('returns an empty grid for an empty string', () => {
    expect(textToDots('').every((row) => row.length === 0)).toBe(true);
  });

  it('lights the expected pixels — E is a full top bar and a full bottom bar', () => {
    const e = textToDots('E');
    expect(e[0]).toEqual([true, true, true, true, true]);
    expect(e[6]).toEqual([true, true, true, true, true]);
    // ...and a notch on the right of the middle bar
    expect(e[3]).toEqual([true, true, true, true, false]);
  });

  it('every glyph fits inside 5 bits', () => {
    for (const [ch, rows] of Object.entries(FONT_5x7)) {
      expect(rows, ch).toHaveLength(GLYPH_H);
      for (const row of rows) expect(row, ch).toBeLessThan(1 << GLYPH_W);
    }
  });
});

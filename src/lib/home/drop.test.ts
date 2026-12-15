import { describe, expect, it } from 'vitest';
import { isOverTarget, scatter } from './drop';

const target = { left: 100, top: 100, width: 200, height: 80 };

describe('isOverTarget', () => {
  it('accepts a sticker centred on the target', () => {
    expect(isOverTarget({ left: 110, top: 105, width: 180, height: 70 }, target)).toBe(true);
  });

  it('accepts a near miss inside the tolerance', () => {
    // centre 60px right of target centre; half-width 100 * 0.75 = 75
    expect(isOverTarget({ left: 170, top: 100, width: 200, height: 80 }, target)).toBe(true);
  });

  it('rejects a sticker beside the target', () => {
    expect(isOverTarget({ left: 300, top: 100, width: 200, height: 80 }, target)).toBe(false);
  });

  it('rejects a sticker above the target', () => {
    expect(isOverTarget({ left: 100, top: 20, width: 200, height: 80 }, target)).toBe(false);
  });
});

describe('scatter', () => {
  it('never starts a sticker in its own cell', () => {
    const order = scatter(6);
    order.forEach((cell, i) => expect(cell).not.toBe(i));
  });

  it('puts exactly one sticker in every cell', () => {
    expect([...scatter(6)].sort()).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('survives a shift that is a multiple of the count', () => {
    const order = scatter(6, 6);
    order.forEach((cell, i) => expect(cell).not.toBe(i));
  });
});

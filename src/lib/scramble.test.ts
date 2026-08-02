import { describe, expect, it } from 'vitest';
import { hashString, scrambleFrame } from './scramble';

describe('scrambleFrame', () => {
  it('returns the exact target at full progress', () => {
    expect(scrambleFrame('AI ENGINEER', 1, 7)).toBe('AI ENGINEER');
  });

  it('preserves length at any progress', () => {
    for (const p of [0, 0.25, 0.5, 0.75, 1]) {
      expect(scrambleFrame('AI ENGINEER', p, 7)).toHaveLength(11);
    }
  });

  it('preserves whitespace positions', () => {
    for (const p of [0, 0.3, 0.6]) {
      expect(scrambleFrame('AI ENGINEER', p, 7)[2]).toBe(' ');
    }
  });

  it('is fully scrambled at zero progress', () => {
    const frame = scrambleFrame('ABCDEFGH', 0, 7);
    expect(frame).not.toBe('ABCDEFGH');
    // Not one character may have locked yet.
    [...frame].forEach((c, i) => expect(c).not.toBe('ABCDEFGH'[i]));
  });

  it('is deterministic for identical inputs', () => {
    expect(scrambleFrame('ABCDEFGH', 0.4, 7)).toBe(scrambleFrame('ABCDEFGH', 0.4, 7));
  });

  it('differs between seeds', () => {
    expect(scrambleFrame('ABCDEFGH', 0.4, 7)).not.toBe(scrambleFrame('ABCDEFGH', 0.4, 99));
  });

  it('resolves monotonically — a locked character never unlocks', () => {
    const target = 'MULTILINGUAL RAG PLATFORM';
    for (let a = 0; a < 1; a += 0.1) {
      const early = scrambleFrame(target, a, 3);
      const late = scrambleFrame(target, a + 0.1, 3);
      [...early].forEach((c, i) => {
        if (c === target[i]) expect(late[i]).toBe(c);
      });
    }
  });

  it('clamps progress outside 0..1', () => {
    expect(scrambleFrame('ABC', 5, 1)).toBe('ABC');
    expect(scrambleFrame('ABC', -5, 1)).not.toBe('ABC');
  });

  it('handles the empty string and a single character', () => {
    expect(scrambleFrame('', 0.5, 1)).toBe('');
    expect(scrambleFrame('A', 1, 1)).toBe('A');
    expect(scrambleFrame('A', 0, 1)).not.toBe('A');
  });

  it('only ever emits glyphs from the scramble charset', () => {
    const allowed = new Set([...'█01<>/\\[]{}|=+-*#@$%&', ...'ABCDEFGH']);
    for (const p of [0, 0.2, 0.5, 0.8]) {
      for (const ch of scrambleFrame('ABCDEFGH', p, 11)) expect(allowed.has(ch)).toBe(true);
    }
  });
});

describe('hashString', () => {
  it('is deterministic', () => {
    expect(hashString('AI ENGINEER')).toBe(hashString('AI ENGINEER'));
  });

  it('differs for different inputs', () => {
    expect(hashString('AI ENGINEER')).not.toBe(hashString('AI ENGINEERS'));
  });

  it('returns a finite non-negative integer', () => {
    for (const s of ['', 'A', 'Multilingual RAG Platform']) {
      const h = hashString(s);
      expect(Number.isInteger(h)).toBe(true);
      expect(h).toBeGreaterThanOrEqual(0);
    }
  });
});

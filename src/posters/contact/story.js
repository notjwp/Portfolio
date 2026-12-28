// The story of the Contact poster. A head of marble, broken two thousand years ago; what is left of it is above all a mouth. Say hello, and it answers: the lines behind it are Morse code,
// HELLO over and over, and every letter you write goes through the stone and flies off along one of them. As you scroll the head comes apart along four clean cuts. It is gold inside,
// and in each gap there is one way to reach Jeevan.
const MORSE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', '.': '.-.-.-', ',': '--..--', '?': '..--..', '!': '-.-.--', '@': '.--.-.', "'": '.----.', '-': '-....-', '/': '-..-.', ':': '---...' };
export const morse = (c) => MORSE[c.normalize('NFD')[0]?.toUpperCase()] ?? null;
// a word as strokes: [start, length] in poster units, and how long all of it is. A dot has no length, only its round ends
export const DASH = 76, STEP = 19.5, LETTER = 34;
export const strokes = (word, k = 1) => { const out = []; let s = 0; for (const c of word) { for (const m of morse(c) ?? '') { const l = m === '-' ? DASH : 0; out.push([s * k, l * k]); s += l + STEP; } s += LETTER; } return [out, (s - LETTER - STEP) * k]; };

// the head in its own drawing, 1024 x 1024: where it is sawn, the middle it turns about (across, and how deep), its mouth
export const CUT = [0, 190, 372, 540, 770, 1024], AXIS = [520, 60], MOUTH = 537;
// where it stands: x, y of the corner of the drawing, size.   open: size when it is in pieces, the height of a gap, the middle of the pile
export const PLACE = { wide: { head: [518, 26, 0.85], open: [0.69, 104, 604] }, tall: { head: [637.6, 322, 0.62], open: [0.5, 142, 596] } };
// the lines: size, distance from one to the next, how far up they run, and where they may be: x0, y0, x1, y1. They go round the lettering
export const LINES = { wide: { k: 1, gap: 50, mid: [960, 470], in: [66, 50, 1852, 832], off: [[0, 0, 478, 388], [1340, 0, 1920, 352]] }, tall: { k: 0.6, gap: 31, mid: [960, 640], in: [690, 318, 1230, 1050], off: [[0, 0, 0, 0], [0, 0, 0, 0]] } };
export const SLANT = -40;
// HELLO in small under the title: the middle of each letter, and their height
export const KEY = { x: [1478, 1563, 1643, 1728, 1810], y: 303 };
// the two boxes you can use: x, y, width, height   the line in each gap: its left end and its width
// LOW: their upper edge and height on a phone, where they need the room
export const BOX = { reach: [76, 850, 870, 272], write: [974, 850, 870, 272] }, LOW = [826, 312], SIGN = { wide: [96, 1728], tall: [700, 520] };

// scrolling: when it leaves its place, and when each cut opens. It does not close again: the page ends with the head open and all four names there.   TURN: how far the pieces have turned by then
export const LEAVE = [0.02, 0.16], OPEN = [0, 1, 2, 3].map((i) => [0.13 + 0.15 * i, 0.29 + 0.15 * i]), TURN = [0.12, 1, 4.85];

const flat = { turn: 0, rise: 0, on: 0, sep: 0, away: 0, sway: 2.4 };
const tour = (home, wide, last, up = 1) => [
  { at: 0.0, box: home, ...flat },
  { at: 0.02, box: home },
  { at: 0.17, box: wide, turn: -5, rise: 12 * up, away: 1, sway: 3 },
  { at: 0.42, box: wide, turn: 6, rise: 15 * up },
  { at: 0.7, box: wide, turn: -6, rise: 14 * up },
  { at: 1.0, box: last, turn: 3.5, rise: 13 * up, away: 1, sway: 3 },
];
export const WIDE = tour([960, 600, 1920, 1200], [960, 600, 2010, 1256], [960, 600, 1900, 1188]), TALL = tour([960, 600, 555, 1200], [960, 600, 580, 1254], [960, 600, 568, 1228], 0.62);
// a tall window, see lib/stage.js: [screens of scroll, how far the story is]
export const PHONE = [[0, 0], [0.9, 0], [3.0, 1]];

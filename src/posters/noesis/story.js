// seam: light in the cracks   burst: how far the head has come apart   run: how far the thread has been pulled
// snip: the cut               fall: the cut end dropping               bar: the refused line being stamped
const flat = { turn: 0, rise: 0, on: 0, sep: 0.22, shade: 0, seam: 0, burst: 0, ball: 1, run: 0, snip: 0, fall: 0, bar: 1, sway: 5 };
export const WIDE = [
  { at: 0.0, box: [960, 600, 1920, 1200], ...flat },
  { at: 0.04, box: [960, 600, 1920, 1200] },
  { at: 0.14, box: [650, 580, 1360, 1030], on: 100, turn: -30, rise: 5, sep: 1, shade: 1, seam: 1 },
  { at: 0.28, box: [590, 500, 1200, 1000], on: 120, turn: 14, rise: -5, burst: 0.8, seam: 0.7 },
  { at: 0.39, box: [600, 400, 820, 620], on: 100, turn: 20, rise: -6, burst: 1, seam: 0.5, sway: 8 },
  { at: 0.46, box: [760, 350, 760, 560], on: 90, turn: 12, rise: -3, run: 0.14, bar: 0 },
  { at: 0.56, box: [1200, 380, 620, 450], on: 40, turn: -16, rise: 6, run: 0.56, ball: 0.62, sway: 5 },
  { at: 0.65, box: [1690, 420, 560, 400], on: 40, turn: 14, rise: 5, run: 1, ball: 0.4 },
  { at: 0.69, box: [1720, 470, 540, 400], on: 40, turn: 9, rise: 3, run: 1, snip: 1 },
  { at: 0.755, box: [1560, 1062, 860, 380], on: 40, turn: -8, rise: 5, fall: 1, bar: 0.0, snip: 1 },
  { at: 0.80, box: [1500, 1056, 880, 390], on: 40, turn: -4, rise: 4, fall: 1.35, bar: 1, seam: 0.8 },
  { at: 0.83, box: [1488, 1054, 890, 395], on: 40, turn: -1, rise: 4, fall: 1.6 },
  { at: 0.91, box: [900, 600, 1900, 1220], on: 60, turn: -16, rise: 3, run: 0.12, burst: 0.28, seam: 1, snip: 0, fall: 2, ball: 1 },
  { at: 0.985, box: [960, 600, 1920, 1200], ...flat, fall: 2 },
  { at: 1.0, box: [960, 600, 1920, 1200], fall: 2 },
];
export const TALL = [
  { at: 0.0, box: [552, 600, 500, 1200], ...flat },
  { at: 0.04, box: [552, 600, 500, 1200] },
  { at: 0.15, box: [560, 580, 600, 1090], on: 100, turn: -28, rise: 5, sep: 1, shade: 1, seam: 1 },
  { at: 0.29, box: [590, 480, 660, 1000], on: 120, turn: 14, rise: -5, burst: 0.8, seam: 0.7 },
  { at: 0.40, box: [600, 390, 470, 760], on: 100, turn: 18, rise: -6, burst: 1, seam: 0.5 },
  { at: 0.47, box: [730, 350, 420, 640], on: 90, turn: 10, rise: -3, run: 0.14, bar: 0 },
  { at: 0.56, box: [1200, 400, 340, 560], on: 40, turn: -14, rise: 6, run: 0.56, ball: 0.62 },
  { at: 0.65, box: [1720, 430, 320, 560], on: 40, turn: 12, rise: 5, run: 1, ball: 0.4 },
  { at: 0.69, box: [1730, 480, 320, 560], on: 40, turn: 8, rise: 3, snip: 1 },
  { at: 0.755, box: [1690, 890, 420, 560], on: 40, turn: -8, rise: 5, fall: 1, bar: 0.0, snip: 1 },
  { at: 0.80, box: [1500, 850, 800, 560], on: 40, turn: -4, rise: 4, fall: 1.35, bar: 1, seam: 0.8 },
  { at: 0.83, box: [1490, 845, 806, 560], on: 40, turn: -1, rise: 4, fall: 1.6 },
  { at: 0.92, box: [600, 600, 760, 1240], on: 60, turn: -14, rise: 3, run: 0.12, burst: 0.28, seam: 1, snip: 0, fall: 2, ball: 1 },
  { at: 0.985, box: [552, 600, 500, 1200], ...flat, fall: 2 },
  { at: 1.0, box: [552, 600, 500, 1200], fall: 2 },
];
// when Contact follows: this page lies still while the next one is printed over it, along the lines of its Morse code
const lie = (box) => [{ at: 1.25, box, ...flat, fall: 2, sway: 2.4 }];
export const NEXT = { from: 1.001, at: 1.25, over: { full: 0.93 }, wide: lie([960, 600, 1920, 1200]), tall: lie([552, 600, 500, 1200]) };

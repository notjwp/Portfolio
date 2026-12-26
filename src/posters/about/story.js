// The story of the About poster. The drawing is made before your eyes, the two hands reach for each other and touch, and the spark between them opens the page:
// behind it is the sky. The ink of the hands goes round in it like stars do, and becomes the scales, the arrow and the ship, one for each thing Jeevan does:
// decide, clear, build. It ends there, in the sky with the ship: never back on the page it began with.
// When a project follows (all pages in one file), the ship's ink sails on: every dot comes down on the next poster and prints it. See NEXT.
// The camera leans over the page before. In the sky it stays where it is and the sky turns.
// The times below are on the story's own clock, which runs from 0 to END while the page is scrolled from 0 to 1, and on into the next poster.
export const END = 0.74;
export const BEAT = {
  apart: [0.012, 0.062], near: [0.066, 0.112], touch: 0.112,           // the hands draw back, then close in
  light: [0.113, 0.205], dark: [0.127, 0.222], leave: [0.118, 0.232],  // the light runs out, the sky opens behind it, the ink lets go of the page
  say: [[0.196, 0.228, 0.292, 0.314], [0.345, 0.378, 0.448, 0.466], [0.497, 0.53, 0.598, 0.616], [0.65, 0.684, 0.742, 0.766]],   // words: come, there, go, gone
  turn: [[0.296, 0.372], [0.45, 0.524], [0.6, 0.676]],                 // from one picture to the next
  land: 0.392,                                                        // the star comes down in the pan
  settle: [0.75, 0.858], clear: [0.822, 0.882], dry: [0.868, 0.914],   // only with a poster after this one: the ink comes down on it, the sky goes, the dots are the poster
};
// where the gold star is: [when, what it is with]
export const STAR = [[0.116, 'gap'], [0.2, 'words'], [0.298, 'words'], [0.366, 'above'], [0.392, 'pan'], [0.452, 'pan'], [0.52, 'tip'], [0.6, 'tip'], [0.67, 'mast'], [0.752, 'mast'], [0.858, 'next']];

// a phone cannot show the whole page at once: there the story waits while you read the short text and the list (READ), and only then the hands begin
export const READ = 0.17, HOLD = 0.0119;
export const clock = (p, tall) => (!tall || p >= 1 ? p * END : p < READ ? (p / READ) * HOLD : HOLD + ((p - READ) / (1 - READ)) * (END - HOLD));
const wide = (q) => q / END, tall = (q) => READ + ((q - HOLD) / (END - HOLD)) * (1 - READ);

const flat = { turn: 0, rise: 0, on: 0, sep: 0, sway: 3, deep: 1 };
export const WIDE = [
  { at: 0.0, box: [960, 600, 1920, 1200], ...flat },
  { at: wide(0.008), box: [960, 600, 1920, 1200] },
  { at: wide(0.05), box: [960, 610, 1980, 1238], turn: -7, rise: -22, sway: 4 },
  { at: wide(0.088), box: [960, 610, 1960, 1225], turn: 5, rise: -18 },
  { at: wide(0.122), box: [960, 600, 1920, 1200], turn: 2, rise: -7 },
  { at: wide(0.15), box: [960, 600, 1920, 1200], turn: 0, rise: 0, sway: 3.4 },
  { at: 1.0, box: [960, 600, 1920, 1200], turn: 0, rise: 0 },
];
export const TALL = [
  { at: 0.0, box: [960, 600, 555, 1200], ...flat },
  { at: 0.006, box: [960, 600, 555, 1200] },
  { at: 0.05, box: [1456, 700, 826, 1200], turn: 3, rise: -14, sway: 2 },   // the short text and the list, readable on a phone
  { at: 0.075, box: [1456, 700, 826, 1200], turn: 1, rise: -12 },
  { at: 0.108, box: [484, 700, 876, 1200], turn: -3, rise: -12 },
  { at: 0.133, box: [484, 700, 876, 1200], turn: -1, rise: -10 },
  { at: READ, box: [960, 594, 600, 1200], turn: -3, rise: -16, sway: 4 },
  { at: tall(0.05), box: [960, 590, 640, 1200], turn: -7, rise: -24 },
  { at: tall(0.088), box: [960, 590, 640, 1200], turn: 5, rise: -20 },
  { at: tall(0.122), box: [960, 600, 555, 1200], turn: 2, rise: -7 },
  { at: tall(0.15), box: [960, 600, 555, 1200], turn: 0, rise: 0, sway: 3.4 },
  { at: 1.0, box: [960, 600, 555, 1200], turn: 0, rise: 0 },
];
// the next poster lies under the sky, exactly where it will be (see stage.js, "under"). seen: from when on it has to be drawn. The depth goes, so the dots and the poster move as one
const on = (box) => [{ at: 1.0, box, ...flat, sway: 3.4 }, { at: 1.12, box, deep: 0, sway: 3 }, { at: 1.24, box, deep: 0, sway: 3 }];
export const NEXT = { from: 0.995, at: 1.24, under: { seen: 0.44 }, wide: on([960, 600, 1920, 1200]), tall: on([960, 600, 555, 1200]) };

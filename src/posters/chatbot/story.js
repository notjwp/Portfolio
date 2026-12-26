// The story of the chatbot, told by the three words down the edge of the poster: ask, search, cite. Stops: see lib/tour.js.
// dim: the poster stepping back   sep: how far its layers lift
// What happens in between, as [from, to] on the same scroll:
export const BEAT = {
  say: [0.012, 0.272],     // ask: the question leaves his mouth on a ribbon, and turns over into Chinese where A becomes 文
  glow: [0.232, 0.33],     // it reaches the library
  rush: [0.25, 0.43],      // search: the scrolls leave the shelves and open on the way past
  wall: [0.395, 0.468],    // all of them, side by side
  front: [0.47, 0.545],    // the search goes over them
  drop: [0.476, 0.562],    // the ones that do not fit close and fall
  pick: [0.527, 0.568],    // five are left
  gone: [0.57, 0.612],     // and then one
  mark: [0.618, 0.642],    // its line is marked
  close: [0.7, 0.727], fade: [0.724, 0.744],   // cite: the page lies down on Fig. II and closes around that line
  row: [0.724, 0.756], said: [0.754, 0.778],
  melt: [0.778, 0.82], back: [0.982, 0.999],   // Hermes comes apart into letters, and is whole again
};
// the letters spell "source", in four of the seven languages. [when, shape], see letterVert
export const SPELL = [[0.796, 0], [0.83, 1], [0.846, 1], [0.87, 2], [0.883, 2], [0.907, 3], [0.92, 3], [0.944, 4], [0.96, 4], [0.986, 5]];

// where the ribbon goes: x, y, height. It turns over at `gate`, between the two circles on the halo
export const PATH = [[519, 424, 34], [506, 478, 96], [476, 560, 150], [462, 650, 184], [506, 732, 200], [592, 748, 204], [660, 684, 198], [676, 580, 184], [664, 470, 164], [676, 340, 138], [724, 246, 108], [792, 256, 86], [813, 330, 80], [826, 420, 92], [880, 500, 116], [990, 532, 140], [1110, 505, 146], [1230, 440, 120], [1318, 378, 60], [1360, 348, 2]];
export const SAY = { long: 583, high: 76, gate: 11.6 };   // gate: which point of the path

// the page that is found: [when, middle x, y, height, width, three turns, how far open]. y as a function of the line it is marked on, once it lies down
const MID = [1342, 492];
export const LEAF = {
  wide: [[0.385, 1362, 348, 6, 15, 0, 0, 1.1, 0], [0.445, ...MID, 190, 70, 0, 0, 0, 1], [0.527, ...MID, 190, 70, 0, 0, 0, 1], [0.568, ...MID, 430, 151, 0, 0, 0, 1], [0.576, ...MID, 430, 151, 0, 0, 0, 1], [0.614, ...MID, 760, 292, -0.05, 0.1, 0.015, 1], [0.65, ...MID, 790, 298, 0.02, -0.07, -0.01, 1], [0.695, 1487, 0, 3, 786, 0, 0, 0, 1]],
  tall: [[0.385, 1362, 348, 6, 15, 0, 0, 1.1, 0], [0.445, ...MID, 190, 70, 0, 0, 0, 1], [0.527, ...MID, 190, 70, 0, 0, 0, 1], [0.568, ...MID, 430, 52, 0, 0, 0, 1], [0.576, ...MID, 430, 52, 0, 0, 0, 1], [0.614, ...MID, 500, 250, -0.05, 0.08, 0.015, 1], [0.65, ...MID, 520, 256, 0.02, -0.06, -0.01, 1], [0.695, 1487, 0, 3, 786, 0, 0, 0, 1]],
};
export const FIVE = { wide: [180, 430], tall: [62, 430] };   // how the last five stand: how far apart, how high

const flat = { turn: 0, rise: 0, on: 0, sep: 0.2, dim: 0, sway: 3 };
export const WIDE = [
  { at: 0.0, box: [960, 600, 1920, 1200], ...flat },
  { at: 0.01, box: [960, 600, 1920, 1200] },
  { at: 0.055, box: [545, 520, 800, 600], turn: -13, rise: 3, sep: 1.4, on: 30 },
  { at: 0.105, box: [560, 540, 900, 660], turn: 9, rise: 7, on: 40 },
  { at: 0.155, box: [690, 450, 780, 600], turn: 17, rise: 4 },
  { at: 0.195, box: [880, 400, 800, 560], turn: 4, rise: -4 },
  { at: 0.232, box: [1110, 430, 900, 600], turn: -10, rise: 0 },
  { at: 0.265, box: [1342, 480, 640, 500], turn: -2, sep: 0.6, on: 0 },
  { at: 0.305, box: [1342, 492, 900, 804], turn: 0, rise: 0, dim: 0.45, sep: 0.2 },
  { at: 0.41, box: [1342, 492, 900, 804], turn: 5, dim: 0.8 },
  { at: 0.468, box: [1342, 492, 1400, 900], turn: -15, rise: 4, dim: 0.95 },
  { at: 0.53, box: [1342, 492, 1420, 900], turn: 9, rise: 2, dim: 0.95 },
  { at: 0.57, box: [1342, 492, 1000, 804], turn: 0, rise: 0 },
  { at: 0.645, box: [1342, 492, 1000, 804], turn: -3, dim: 0.9 },
  { at: 0.695, box: [1487, 940, 1200, 800], turn: 0, rise: 6, dim: 0 },
  { at: 0.738, box: [1487, 1048, 920, 430], turn: -4, rise: 2 },
  { at: 0.776, box: [1487, 1052, 868, 388], turn: 0, rise: 0 },
  { at: 0.82, box: [620, 560, 1350, 1120], turn: -10, rise: 5, dim: 0.5 },
  { at: 0.848, box: [960, 600, 1740, 900], turn: -6, rise: 5, dim: 1, on: 60 },
  { at: 0.9, box: [960, 600, 1700, 900], turn: 6, rise: 4, dim: 1 },
  { at: 0.95, box: [960, 600, 1500, 880], turn: 2, rise: 3, dim: 1 },
  { at: 0.985, box: [930, 610, 1920, 1200], turn: 0, rise: 0, dim: 0, on: 0 },
  { at: 1.0, box: [960, 600, 1920, 1200], ...flat },
];
export const TALL = [
  { at: 0.0, box: [520, 600, 500, 1200], ...flat },
  { at: 0.01, box: [520, 600, 500, 1200] },
  { at: 0.055, box: [500, 540, 470, 760], turn: -10, rise: 3, sep: 1.4, on: 30 },
  { at: 0.105, box: [530, 560, 480, 820], turn: 8, rise: 6, on: 40 },
  { at: 0.155, box: [660, 470, 440, 760], turn: 14, rise: 4 },
  { at: 0.195, box: [850, 400, 420, 660], turn: 4, rise: -3 },
  { at: 0.232, box: [1090, 440, 520, 800], turn: -8, rise: 0 },
  { at: 0.265, box: [1342, 480, 530, 700], turn: -2, sep: 0.6, on: 0 },
  { at: 0.305, box: [1342, 492, 440, 960], turn: 0, rise: 0, dim: 0.45, sep: 0.2 },
  { at: 0.41, box: [1342, 492, 440, 960], turn: 4, dim: 0.8 },
  { at: 0.468, box: [1342, 492, 700, 1300], turn: -12, rise: 4, dim: 0.95 },
  { at: 0.53, box: [1342, 492, 600, 1200], turn: 7, rise: 2, dim: 0.95 },
  { at: 0.57, box: [1342, 492, 450, 1000], turn: 0, rise: 0 },
  { at: 0.645, box: [1342, 492, 450, 1000], turn: -3, dim: 0.9 },
  { at: 0.695, box: [1487, 860, 830, 1000], turn: 0, rise: 6, dim: 0 },
  { at: 0.738, box: [1487, 850, 830, 760], turn: -3, rise: 2 },
  { at: 0.776, box: [1487, 850, 820, 740], turn: 0, rise: 0 },
  { at: 0.82, box: [560, 600, 700, 1250], turn: -8, rise: 5, dim: 0.5 },
  { at: 0.848, box: [960, 600, 1560, 900], turn: -5, rise: 5, dim: 1, on: 60 },
  { at: 0.9, box: [960, 600, 1500, 900], turn: 5, rise: 4, dim: 1 },
  { at: 0.95, box: [960, 600, 1240, 880], turn: 2, rise: 3, dim: 1 },
  { at: 0.985, box: [540, 600, 700, 1240], turn: 0, rise: 0, dim: 0, on: 0 },
  { at: 1.0, box: [520, 600, 500, 1200], ...flat },
];

// When the Sentinel follows: the letters go home, and the word the scroll has marked opens into the page it was pointing at.
export const NEXT = {
  from: 0.96,
  wide: [
    { at: 0.99, turn: -3, rise: 1, box: [900, 660, 1500, 1020], dim: 0, on: 0 },
    { at: 1.025, box: [807, 696, 700, 460], ...flat, on: 24, door: 0.5 },
  ],
  tall: [
    { at: 0.99, turn: -3, rise: 1, box: [640, 660, 700, 1160], dim: 0, on: 0 },
    { at: 1.025, box: [781, 696, 360, 560], ...flat, on: 24, door: 0.5 },
  ],
  // fit: half width and height before and after it opens, corner. The rest is when things happen, as the next poster grows from 0 to 1
  door: { at: 1.13, x: 804.7, y: 700.6, z: 24, rot: 1.6, scale: 0.07, fit: [71, 18, 71, 46, 0], tint: 0x8ea8ff, show: [0.185, 0.24], open: [0.19, 0.33], seen: [0.3, 0.5], dark: [0.5, 0.78], veil: [0.64, 0.95] },
};

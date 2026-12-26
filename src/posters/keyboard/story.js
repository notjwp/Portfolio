// dark: the lights    dawn: how far morning has spread    build: keys from arc to keyboard
// type: letters of "light" pressed so far                 pick: the offered word being chosen
const flat = { turn: 0, rise: 0, on: 0, sep: 0.2, dark: 0, dawn: 0, build: 0, type: 0, pick: 0, sway: 3 };
export const WIDE = [
  { at: 0.0, box: [960, 600, 1920, 1200], ...flat },
  { at: 0.04, box: [960, 600, 1920, 1200] },
  { at: 0.11, box: [1200, 590, 1300, 960], dark: 1 },
  { at: 0.20, box: [1246, 520, 1000, 760], dark: 1 },
  { at: 0.28, box: [1360, 330, 720, 470], dark: 1, turn: 6 },
  { at: 0.33, box: [1384, 270, 650, 410], build: 0, sep: 0.6, turn: -3, rise: -6 },
  { at: 0.44, box: [1384, 570, 860, 520], build: 1, sep: 1, turn: -16, rise: -34, on: 225 },
  { at: 0.51, box: [1366, 590, 640, 380], build: 1, sep: 1, turn: -20, rise: -55, on: 225, type: 0 },
  { at: 0.60, box: [1390, 590, 620, 370], turn: 8, rise: -52, on: 225, type: 2 },
  { at: 0.68, box: [1384, 575, 680, 400], turn: 16, rise: -46, on: 225, type: 4, pick: 0 },
  { at: 0.72, box: [1384, 560, 720, 430], turn: 6, rise: -38, on: 225, type: 4.4, pick: 1, dawn: 0 },
  { at: 0.81, box: [1200, 600, 1500, 1050], turn: 0, rise: -20, on: 120, build: 1, sep: 1, dawn: 1, pick: 1 },
  { at: 0.84, box: [1160, 600, 1620, 1080], turn: 0, rise: -16, on: 100, build: 1, sep: 1, dawn: 1 },
  { at: 0.93, box: [1000, 600, 1900, 1200], turn: 4, rise: -4, on: 20, build: 0, sep: 0.4, dark: 0, type: 4.4 },
  { at: 0.985, box: [960, 600, 1920, 1200], ...flat, dawn: 1, type: 4.4, pick: 1 },
  { at: 1.0, box: [960, 600, 1920, 1200], dawn: 1 },
];
export const TALL = [
  { at: 0.0, box: [1384, 600, 500, 1200], ...flat },
  { at: 0.04, box: [1384, 600, 500, 1200] },
  { at: 0.11, box: [1340, 520, 460, 860], dark: 1, turn: -7 },
  { at: 0.20, box: [1330, 400, 440, 620], dark: 1, turn: 6 },
  { at: 0.28, box: [1384, 330, 470, 600], dark: 1, turn: -4 },
  { at: 0.33, box: [1384, 300, 460, 570], build: 0, sep: 0.6, turn: -3, rise: -6 },
  { at: 0.44, box: [1384, 560, 620, 700], build: 1, sep: 1, turn: -14, rise: -34, on: 225 },
  { at: 0.51, box: [1384, 600, 600, 560], build: 1, sep: 1, turn: -9, rise: -52, on: 225, type: 0 },
  { at: 0.60, box: [1384, 600, 570, 520], turn: 9, rise: -50, on: 225, type: 2 },
  { at: 0.68, box: [1384, 590, 600, 460], turn: 8, rise: -46, on: 225, type: 4, pick: 0 },
  { at: 0.72, box: [1384, 570, 620, 480], turn: 4, rise: -38, on: 225, type: 4.4, pick: 1, dawn: 0 },
  { at: 0.80, box: [1384, 600, 720, 1200], turn: 0, rise: -20, on: 50, build: 1, sep: 1, dawn: 1, pick: 1 },
  { at: 0.84, box: [1384, 610, 680, 1130], turn: 0, rise: -16, on: 40, build: 1, sep: 1, dawn: 1 },
  { at: 0.93, box: [1384, 600, 620, 1200], turn: 3, rise: -4, on: 20, build: 0, sep: 0.4, dark: 0, type: 4.4 },
  { at: 0.985, box: [1384, 600, 500, 1200], ...flat, dawn: 1, type: 4.4, pick: 1 },
  { at: 1.0, box: [1384, 600, 500, 1200], dawn: 1 },
];

// When Noesis follows: the keys fold back into the arc, he looks at N, and it is behind the key.
export const NEXT = {
  from: 0.85,
  wide: [
    { at: 0.915, box: [1330, 430, 1240, 820], turn: 5, rise: -5, on: 20, build: 0, sep: 0.4, dark: 0, type: 4.4, door: 0.4 },
    { at: 0.965, box: [1450, 215, 480, 320], ...flat, on: 20, dawn: 1, type: 4.4, pick: 1, door: 1 },
  ],
  tall: [
    { at: 0.915, box: [1384, 440, 560, 900], turn: 4, rise: -5, on: 20, build: 0, sep: 0.4, dark: 0, type: 4.4, door: 0.4 },
    { at: 0.965, box: [1450, 220, 260, 400], ...flat, on: 20, dawn: 1, type: 4.4, pick: 1, door: 1 },
  ],
  door: { at: 1.15, x: 1474.8, y: 180.2, z: 20, rot: 33.14, scale: 0.0215, fit: [23.1, 16.4, 23.1, 16.4, 0.6], bend: 167, tint: 0x0d0c0b, show: [0.1, 0.2], open: [0, 1], seen: [0.2, 0.42], dark: [0, 1], veil: [0.55, 0.95] },
};

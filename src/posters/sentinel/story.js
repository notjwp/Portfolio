// The story of The Sentinel. Stops: see lib/tour.js.
// sep: how far the layers lift   shade: shadow strength   code: eyes read line 43
// What happens in between, as [from, to] on the same scroll:
export const BEAT = {
  drain: [0.012, 0.075],   // the red runs out of line 43: nobody has noticed it yet
  crawl: [0.05, 0.4],      // five snakes leave the picture and cross the page
  sight: [0.2, 0.32],      // the eyes lock on
  orbit: [0.25, 0.37, 0.53, 0.63],   // the ring of eyes tips over and circles his head, then goes back
  gaze: [0.425, 0.575],    // the look goes out over the page: four snakes were noise, one was not
  flee: [0.535, 0.655],    // that one is put where it belongs
  flat: [0.632, 0.66], settle: [0.658, 0.678],
};

const START = { on: 0, turn: 0, rise: 0, sep: 0.22, shade: 0, code: 0 };
const WIDE_BEATS = [
  { at: 0.10, box: [690, 330, 860, 640],    on: 40,  turn: -20, rise: -16, sep: 0.42, shade: 1,   code: 0 },
  { at: 0.21, box: [600, 690, 1120, 760],   on: 20,  turn: -16, rise: -40, sep: 0.3,  shade: 1,   code: 0 },
  { at: 0.32, box: [1020, 690, 1500, 960],  on: 60,  turn: 20,  rise: -24, sep: 0.6,  shade: 1,   code: 0 },
  { at: 0.42, box: [1330, 580, 1060, 900],  on: 160, turn: 9,   rise: -6,  sep: 0.95, shade: 1,   code: 0 },
  { at: 0.51, box: [960, 620, 1900, 1220],  on: 60,  turn: -8,  rise: 9,   sep: 0.7,  shade: 1,   code: 0 },
  { at: 0.55, box: [900, 660, 1760, 1130],  on: 60,  turn: -4,  rise: 6,   sep: 0.7,  shade: 1,   code: 0 },
  { at: 0.63, box: [500, 1010, 980, 440],   on: 60,  turn: 18,  rise: 4,   sep: 0.8,  shade: 0.9, code: 1 },
  { at: 0.69, box: [500, 1010, 880, 400],   on: 90,  turn: 3,   rise: 5,   sep: 1.1,  shade: 0.9, code: 1 },
  { at: 0.79, box: [1290, 560, 1300, 1060], on: 190, turn: 22,  rise: 4,   sep: 1.4,  shade: 1,   code: 0 },
  { at: 0.87, box: [1342, 262, 560, 440],   on: 270, turn: -9,  rise: 0,   sep: 1.1,  shade: 0.9, code: 0 },
];
const TALL_BEATS = [
  { at: 0.10, box: [655, 430, 470, 760],    on: 40,  turn: -18, rise: -12, sep: 0.42, shade: 1,   code: 0 },
  { at: 0.21, box: [560, 640, 570, 900],    on: 20,  turn: -12, rise: -34, sep: 0.3,  shade: 1,   code: 0 },
  { at: 0.32, box: [1110, 660, 620, 1000],  on: 60,  turn: 18,  rise: -20, sep: 0.6,  shade: 1,   code: 0 },
  { at: 0.42, box: [1342, 610, 570, 1120],  on: 160, turn: 9,   rise: -4,   sep: 0.95, shade: 1,   code: 0 },
  { at: 0.53, box: [1290, 620, 720, 1200],  on: 60,  turn: -12, rise: 8,   sep: 0.7,  shade: 1,   code: 0 },
  { at: 0.63, box: [330, 690, 640, 420],    on: 60,  turn: 14,  rise: 4,   sep: 0.8,  shade: 0.9, code: 1 },
  { at: 0.69, box: [335, 680, 580, 420],    on: 90,  turn: 3,   rise: 4,   sep: 1,    shade: 0.9, code: 1 },
  { at: 0.79, box: [1342, 600, 660, 1180],  on: 190, turn: 16,  rise: 4,   sep: 1.3,  shade: 1,   code: 0 },
  { at: 0.87, box: [1342, 330, 370, 520],   on: 270, turn: -8,  rise: 0,   sep: 1.1,  shade: 0.9, code: 0 },
];
const alone = (box, beats) => [{ at: 0, box, ...START }, ...beats, { at: 0.98, box, ...START }, { at: 1, box, ...START }];
export const WIDE = alone([960, 600, 1920, 1200], WIDE_BEATS), TALL = alone([1342, 600, 470, 1200], TALL_BEATS);

// When the keyboard follows, the camera goes on, straight into the red eye.
export const NEXT = {
  from: 0.01, wide: WIDE_BEATS, tall: TALL_BEATS,
  door: { at: 1.19, x: 1340.92, y: 225.58, z: 270, rot: 0, scale: 0.0083, fit: [7.4, 7.4, 11.2, 11.2, 11.2], tint: 0x0a0907, show: [0.028, 0.05], open: [0.035, 0.12], seen: [0.11, 0.3], dark: [0.5, 1], veil: [0.95, 1] },
};

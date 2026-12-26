// The story of the 404 poster: a temple that is complete, detailed and very sure of itself, and is not there. It is all front. Come near a stone and it lets go and turns round,
// and there is nothing behind it. Take the columns away and the roof stays up. Go for the way back and all of it comes down to the ground, which is the only thing that is real.
const flat = { turn: 0, rise: 0, on: 0, sep: 0, sway: 4.5 };
export const WIDE = [{ at: 0, box: [960, 600, 1920, 1200], ...flat }, { at: 1, box: [960, 600, 1920, 1200], ...flat }];
export const TALL = [{ at: 0, box: [960, 600, 555, 1200], ...flat }, { at: 1, box: [960, 600, 555, 1200], ...flat }];
// where the drawing lies: x, y of its corner, size. ground: the line it stands on   button: x, y, width, height
export const PLACE = { wide: { at: [222.7, 237, 0.96], ground: 1029, button: [735, 1062, 450, 66] }, tall: { at: [591.4, 454, 0.48], ground: 850, button: [710, 962, 500, 82] } };

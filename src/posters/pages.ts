/**
 * The posters, in the order of the scroll. `id` is the name of the folder and
 * the address (/#chatbot). The numbers are in poster units: a poster is 1920
 * wide and 1200 high.
 */
export interface Page {
  id: string;
  name: string;
  /** What the picture shows, for people who cannot see it. */
  alt: string;
  /** Its stretch of the scroll, in hundredths of a screen. */
  length: number;
  /** The colour of the sheet, and of the highlighted row on it. */
  paper: string;
  accent: string;
  /** What a tall window shows of the still: its middle, in percent of the width. */
  centre: number;
  /** Where the two halves meet, and whether the left one comes first when they are stacked on a phone. */
  split: number;
  leftFirst: boolean;
  /** It has a still of its own for tall windows. */
  own?: boolean;
  /** Slug in projects.ts. */
  project?: string;
  /**
   * What is printed on it and can be followed. `box`: where it stands, as x0,
   * y0, x1, y1. `touch`: where a finger may land. `to`: a place on this page,
   * or the GitHub address of the project (of Jeevan, where there is none).
   */
  printed: { box: Box; touch: Box; to: 'github' | `#${string}` }[];
}

type Box = [number, number, number, number];
/** The address in the left margin, from here to there. */
const margin = (y0: number, y1: number): Page['printed'][number] => ({ box: [-20, y0 - 8, 52, y1 + 8], touch: [-80, y0 - 40, 130, y1 + 40], to: 'github' });

const all: Page[] = [
  {
    id: 'about',
    name: 'About',
    alt: 'Poster about Jeevan W Prakash, AI Engineer. Across the middle, the two hands of Michelangelo\'s Creation of Adam reach for each other and almost touch, with a small gold star in the gap. Four coins on a ring behind them stand for the Multilingual RAG Chatbot, The Sentinel, the Accessibility Keyboard and NOESIS. The list of works is at the lower left, with the line Open to work, a short text about Jeevan at the lower right.',
    length: 920,
    paper: '#2e2c2a',
    accent: '#f0b93a',
    centre: 50,
    split: 972,
    printed: [
      margin(176, 303),
      { box: [690, 897, 893, 936], touch: [480, 830, 930, 937], to: 'github' },
      { box: [75, 1089, 893, 1135], touch: [60, 1089, 920, 1200], to: '#contact' },
    ],
    leftFirst: true,
    own: true,
  },
  {
    id: 'chatbot',
    name: 'Chatbot',
    alt: 'Poster for a multilingual document chatbot: three-faced Hermes under a halo of letters from many scripts holds a scroll with the word source in several languages, beside a library and a question answered with its page number.',
    length: 940,
    paper: '#2e2c2b',
    accent: '#8ea9ff',
    centre: 27.1,
    split: 1064,
    printed: [margin(48, 304)],
    leftFirst: true,
    project: 'multilingual-rag',
  },
  {
    id: 'sentinel',
    name: 'Sentinel',
    alt: 'Poster for The Sentinel, an AI code-audit service: Argus, a hooded figure covered in eyes, holds a staff under a halo of eyes. One red eye reads line 43, a SQL injection.',
    length: 760,
    paper: '#cac2b1',
    accent: '#f0522b',
    centre: 69.9,
    split: 866,
    printed: [margin(28, 254)],
    leftFirst: false,
    project: 'the-sentinel',
  },
  {
    id: 'keyboard',
    name: 'Keyboard',
    alt: 'Poster for an accessibility keyboard worked by hand, eye or voice: the smith Hephaestus raises a tracked hand under an arc of keys, his gaze resting on the letter L.',
    length: 780,
    paper: '#c9c1af',
    accent: '#9a78ff',
    centre: 72.1,
    split: 866,
    printed: [margin(40, 341)],
    leftFirst: false,
    project: 'accessibility-keyboard',
  },
  {
    id: 'noesis',
    name: 'NOESIS',
    alt: 'Poster for NOESIS, a personal agent that judges every action before it runs: a cracked marble head with a lime thread rising from it, beside the three Fates and a refused rm -rf command.',
    length: 720,
    paper: '#2e2d2b',
    accent: '#d9ff43',
    centre: 28.75,
    split: 1064,
    printed: [margin(73, 254)],
    leftFirst: true,
    project: 'noesis',
  },
  {
    id: 'contact',
    name: 'Contact',
    alt: 'Poster with the words Say hello. The broken head of an ancient marble statue fills the middle: one eye, the nose and a slightly open mouth, printed like a photocopy, with a few rows slipped sideways. Behind it, slanting gold dots and dashes spell hello in Morse code.',
    length: 500,
    paper: '#2e2c2a',
    accent: '#f0b93a',
    centre: 50,
    split: 972,
    printed: [margin(176, 303)],
    leftFirst: true,
    own: true,
  },
  {
    id: 'lost',
    name: '404',
    alt: 'Poster with the words This page was a hallucination. Confidently linked, never existed. Below them stands a complete Greek temple with six columns and the number 404 cut into its gable.',
    length: 100,
    paper: '#2e2c2a',
    accent: '#f0b93a',
    centre: 50,
    split: 972,
    printed: [],
    leftFirst: true,
    own: true,
  },
];

/** The one scroll of the home page. */
export const pages = all.slice(0, -1);
/** The page behind an address that does not exist. It is not part of the scroll. */
export const lost = all[all.length - 1];

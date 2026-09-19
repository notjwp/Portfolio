/**
 * The three projects. Edit freely — nothing here is referenced by shape
 * anywhere except through the `Project` interface.
 *
 * This module exports data only. Building table rows is the section's job:
 * importing a component's prop type here would couple the content layer to
 * the presentation layer.
 */

/** Which generative sketch backs each case study (see src/components/canvas). */
export type SketchId =
  | 'embedding-field'
  | 'scan-lattice'
  | 'ripple-matrix'
  | 'dither-field'
  | 'dither-ground';

export interface ProjectLink {
  label: string;
  href: string;
}

export interface Project {
  slug: string;
  /** Two-digit index, shown in the table and on the case spread. */
  index: string;
  title: string;
  /** One line above the narrative: what kind of thing this is. */
  kicker: string;
  /** ~60 words. What it does, plus one non-obvious thing about how. */
  narrative: string;
  role: string;
  stack: string[];
  /**
   * Optional on purpose. Real dates and deployment status are facts about the
   * work that were not supplied, and inventing them would put false claims on
   * a portfolio. Fill them in here and the spec tables pick them up with no
   * component change.
   */
  year?: string;
  status?: string;
  links: ProjectLink[];
  sketch: SketchId;
  /**
   * Must alternate, and must start on `ink` — the Project Index above is paper,
   * so a paper first case would run the two together as one white expanse with
   * no cut between them. The alternation IS the inversion rhythm.
   *
   * The one exception is a case with a `ground`: a fourth spread cannot
   * alternate against both 03 (ink) and Capabilities (paper), so its ground is
   * neither — a one-bit dither that is light at its top edge and solid ink by
   * its foot, which keeps a hard cut on both sides.
   */
  theme: 'paper' | 'ink';
  /** A full-bleed generative ground behind the spread. Optional; see `theme`. */
  ground?: 'dither';
  /**
   * `false` keeps the title inside its column instead of breaking out across
   * the visual. The break-out is the device on every spread; a short one-word
   * title has nothing to anchor it and reads as misplaced, so 04 opts out.
   */
  breakout?: boolean;
}

const MULTI_RAG = 'https://github.com/notjwp/Multilingual-RAG';
const THE_SENTINEL = 'https://github.com/notjwp/The-Sentinel';
const ACCESSIBILITY_KEYBOARD = 'https://github.com/notjwp/Accessibility-Keyboard'
const NOESIS = 'https://github.com/notjwp/Noesis';

export const projects: Project[] = [
  {
    slug: 'multilingual-rag',
    index: '01',
    title: 'Multilingual RAG Platform',
    kicker: 'Retrieval / Evaluation',
    /**
     * No figures in the narrative — the metrics live on the résumé, and a
     * recall score set in running prose reads as a spec sheet rather than as
     * a voice.
     *
     * With the numbers gone the second sentence has to carry the point on the
     * mechanism alone, so it now states the insight directly: the interesting
     * failure was not translation but *script*. People type Hindi in the Latin
     * alphabet, so the query and the corpus disagree on spelling before they
     * ever disagree on language.
     */
    narrative:
      'Cross-lingual document question answering across multiple languages, with the source passage cited behind every answer. The hard case was Hindi typed in the Latin alphabet: the query and the corpus disagree on spelling before they ever disagree on language, so romanized queries are transliterated into native script before search.',
    role: 'Design & Engineering',
    stack: [
      'Python',
      'FastAPI',
      'ChromaDB',
      'Celery',
      'PostgreSQL',
      'Next.js',
      'Docker',
    ],
    links: [{ label: 'GitHub', href: MULTI_RAG }],
    sketch: 'embedding-field',
    theme: 'ink',
  },
  {
    slug: 'the-sentinel',
    index: '02',
    title: 'The Sentinel',
    kicker: 'AI Code-Audit Service',
    narrative:
      'A review service that reads a diff the way a senior engineer would. Static analysis narrows the search space, an LLM reasons over the survivors with repository context, and findings are ranked by exploitability rather than count. Runs in CI and refuses to report noise.',
    role: 'Design & Engineering',
    stack: ['Python', 'GitHub App API', 'FastAPI', 'Docker', 'Redis'],
    links: [{ label: 'GitHub', href: THE_SENTINEL }],
    sketch: 'scan-lattice',
    theme: 'paper',
  },
  {
    slug: 'accessibility-keyboard',
    index: '03',
    title: 'Accessibility Keyboard',
    kicker: 'Assistive Text Entry',
    narrative:
      'A text-entry system for people who cannot use a conventional keyboard. Scanning and dwell input drive an on-device predictive model, so intent is inferred from very few actuations and nothing leaves the machine. Measured in keystrokes saved, not features shipped.',
    role: 'Design & Engineering',
    stack: ['Python', 'Tkinter', 'Ollama', 'MediaPipe'],
    links: [{ label: 'GitHub', href: ACCESSIBILITY_KEYBOARD }],
    sketch: 'ripple-matrix',
    theme: 'ink',
  },
  {
    slug: 'noesis',
    index: '04',
    title: 'NOESIS: Your personal AI agent',
    kicker: 'Personal Agent / Measured',
    /**
     * No figures here either — the scores live on the résumé and in the
     * repository, where the runs that produced them sit beside them.
     */
    narrative:
      'A personal agent that runs on your machine: a goal in plain English, a tool-calling loop, and a verdict. Every call is classified before it runs — reads pass, deletions ask, wiping a disk is refused whatever you answer. Every claim about it is a scored run: one change per cycle, kept if a number moved, reverted and logged if it did not.',
    role: 'Design & Engineering',
    stack: ['Python', 'LangGraph', 'SQLite', 'Textual', 'Docker', 'NVIDIA NIM'],
    links: [{ label: 'GitHub', href: NOESIS }],
    sketch: 'dither-field',
    theme: 'ink',
    ground: 'dither',
    breakout: false,
  },
];

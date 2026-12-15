/**
 * The four projects. Edit freely — every page reads them through the
 * `Project` interface, and the code-built mock for each slug lives in
 * src/components/mocks.
 */

export interface ProjectLink {
  label: string;
  href: string;
}

export interface Project {
  slug: string;
  /** Two-digit index, shown on tiles and case studies. */
  index: string;
  title: string;
  /** One line: what kind of thing this is. */
  kicker: string;
  /** ~60 words. What it does, plus one non-obvious thing about how. */
  narrative: string;
  /** A one-sentence version for tiles and lists. */
  short: string;
  role: string;
  stack: string[];
  /**
   * Optional on purpose. Real dates and deployment status were not supplied,
   * and inventing them would put false claims on a portfolio.
   */
  year?: string;
  status?: string;
  links: ProjectLink[];
  /** The giant background word behind the showcase layers. */
  word: string;
  /** Layer colour for the showcase stack and the project tiles. */
  accent: string;
  /** Text colour that reads on `accent`. */
  onAccent: string;
}

const MULTI_RAG = 'https://github.com/notjwp/Multilingual-RAG';
const THE_SENTINEL = 'https://github.com/notjwp/The-Sentinel';
const ACCESSIBILITY_KEYBOARD = 'https://github.com/notjwp/Accessibility-Keyboard';
const NOESIS = 'https://github.com/notjwp/Noesis';
const NOESIS_LIVE = 'https://noesis-self.vercel.app/';

export const projects: Project[] = [
  {
    slug: 'multilingual-rag',
    index: '01',
    title: 'Multilingual RAG Platform',
    kicker: 'Retrieval / Evaluation',
    narrative:
      'Cross-lingual document question answering across multiple languages, with the source passage cited behind every answer. The hard case was Hindi typed in the Latin alphabet: the query and the corpus disagree on spelling before they ever disagree on language, so romanized queries are transliterated into native script before search.',
    short: 'Answers questions across languages and cites the passage behind every answer.',
    role: 'Design & Engineering',
    stack: ['Python', 'FastAPI', 'ChromaDB', 'Celery', 'PostgreSQL', 'Next.js', 'Docker'],
    links: [{ label: 'GitHub', href: MULTI_RAG }],
    word: 'CITED',
    accent: '#8EA8FF',
    onAccent: '#0B0B0B',
  },
  {
    slug: 'the-sentinel',
    index: '02',
    title: 'The Sentinel',
    kicker: 'AI Code-Audit Service',
    narrative:
      'A review service that reads a diff the way a senior engineer would. Static analysis narrows the search space, an LLM reasons over the survivors with repository context, and findings are ranked by exploitability rather than count. Runs in CI and refuses to report noise.',
    short: 'Reads a diff like a senior engineer and ranks findings by exploitability.',
    role: 'Design & Engineering',
    stack: ['Python', 'GitHub App API', 'FastAPI', 'Docker', 'Redis'],
    links: [{ label: 'GitHub', href: THE_SENTINEL }],
    word: 'AUDIT',
    accent: '#FF6A3D',
    onAccent: '#0B0B0B',
  },
  {
    slug: 'accessibility-keyboard',
    index: '03',
    title: 'Accessibility Keyboard',
    kicker: 'Assistive Text Entry',
    narrative:
      'A text-entry system for people who cannot use a conventional keyboard. Scanning and dwell input drive an on-device predictive model, so intent is inferred from very few actuations and nothing leaves the machine. Measured in keystrokes saved, not features shipped.',
    short: 'Scanning and dwell input with on-device prediction. Nothing leaves the machine.',
    role: 'Design & Engineering',
    stack: ['Python', 'Tkinter', 'Ollama', 'MediaPipe'],
    links: [{ label: 'GitHub', href: ACCESSIBILITY_KEYBOARD }],
    word: 'DWELL',
    accent: '#CDB8FF',
    onAccent: '#0B0B0B',
  },
  {
    slug: 'noesis',
    index: '04',
    title: 'NOESIS',
    kicker: 'Personal Agent',
    narrative:
      'A personal agent that runs on your machine: a goal in plain English, a tool-calling loop, and a verdict. Every call is classified before it runs — reads pass, deletions ask, wiping a disk is refused whatever you answer. Every claim about it is a scored run: one change per cycle, kept if a number moved, reverted and logged if it did not.',
    short: 'A goal in plain English, a tool-calling loop, and a verdict on every call.',
    role: 'Design & Engineering',
    stack: ['Python', 'LangGraph', 'SQLite', 'Textual', 'Docker', 'NVIDIA NIM'],
    links: [
      { label: 'GitHub', href: NOESIS },
      { label: 'Live', href: NOESIS_LIVE },
    ],
    word: 'AGENT',
    accent: '#E6FF80',
    onAccent: '#0B0B0B',
  },
];

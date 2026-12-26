/**
 * The four projects: what the page says about them outside the pictures. That
 * is what search engines and screen readers get, plus the links in the menu.
 */

export interface Project {
  /** The address the project had on the earlier site. It still works, see astro.config.mjs. */
  slug: string;
  title: string;
  /** One line: what kind of thing this is. */
  kicker: string;
  narrative: string;
  stack: string[];
  links: { label: string; href: string }[];
}

const MULTI_RAG = 'https://github.com/notjwp/Multilingual-RAG';
const THE_SENTINEL = 'https://github.com/notjwp/The-Sentinel';
const ACCESSIBILITY_KEYBOARD = 'https://github.com/notjwp/Accessibility-Keyboard';
const NOESIS = 'https://github.com/notjwp/Noesis';
const NOESIS_LIVE = 'https://noesis-self.vercel.app/';

export const projects: Project[] = [
  {
    slug: 'multilingual-rag',
    title: 'Multilingual RAG Chatbot',
    kicker: 'Retrieval / Evaluation',
    narrative:
      'Cross-lingual document question answering across multiple languages, with the source passage cited behind every answer. The hard case was Hindi typed in the Latin alphabet: the query and the corpus disagree on spelling before they ever disagree on language, so romanized queries are transliterated into native script before search.',
    stack: ['Python', 'FastAPI', 'ChromaDB', 'Celery', 'PostgreSQL', 'Next.js', 'Docker'],
    links: [{ label: 'GitHub', href: MULTI_RAG }],
  },
  {
    slug: 'the-sentinel',
    title: 'The Sentinel',
    kicker: 'AI Code-Audit Service',
    narrative:
      'A review service that reads a diff the way a senior engineer would. Static analysis narrows the search space, an LLM reasons over the survivors with repository context, and findings are ranked by exploitability rather than count. Runs in CI and refuses to report noise.',
    stack: ['Python', 'GitHub App API', 'FastAPI', 'Docker', 'Redis'],
    links: [{ label: 'GitHub', href: THE_SENTINEL }],
  },
  {
    slug: 'accessibility-keyboard',
    title: 'Accessibility Keyboard',
    kicker: 'Assistive Text Entry',
    narrative:
      'A text-entry system for people who cannot use a conventional keyboard. Scanning and dwell input drive an on-device predictive model, so intent is inferred from very few actuations and nothing leaves the machine. Measured in keystrokes saved, not features shipped.',
    stack: ['Python', 'Tkinter', 'Ollama', 'MediaPipe'],
    links: [{ label: 'GitHub', href: ACCESSIBILITY_KEYBOARD }],
  },
  {
    slug: 'noesis',
    title: 'NOESIS',
    kicker: 'Personal Agent',
    narrative:
      'A personal agent that runs on your machine: a goal in plain English, a tool-calling loop, and a verdict. Every call is classified before it runs — reads pass, deletions ask, wiping a disk is refused whatever you answer. Every claim about it is a scored run: one change per cycle, kept if a number moved, reverted and logged if it did not.',
    stack: ['Python', 'LangGraph', 'SQLite', 'Textual', 'Docker', 'NVIDIA NIM'],
    links: [
      { label: 'GitHub', href: NOESIS },
      { label: 'Live', href: NOESIS_LIVE },
    ],
  },
];

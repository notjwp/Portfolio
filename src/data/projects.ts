/**
 * The three projects. Edit freely — nothing here is referenced by shape
 * anywhere except through the `Project` interface.
 *
 * This module exports data only. Building table rows is the section's job:
 * importing a component's prop type here would couple the content layer to
 * the presentation layer.
 */

/** Which generative sketch backs each case study (see src/components/canvas). */
export type SketchId = 'embedding-field' | 'scan-lattice' | 'ripple-matrix';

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
   */
  theme: 'paper' | 'ink';
}

// TODO(jeevan): replace every href below with the real repository or live URL.
// Deliberately pointed at the profile rather than a guessed path — a dead link
// on a portfolio is worse than no link.
const PROFILE = 'https://github.com/notjwp';

export const projects: Project[] = [
  {
    slug: 'multilingual-rag',
    index: '01',
    title: 'Multilingual RAG Platform',
    kicker: 'Retrieval / Evaluation',
    narrative:
      'Retrieval that does not degrade when the question and the corpus disagree on language. A hybrid dense-sparse index with cross-lingual reranking, chunk boundaries derived from document structure rather than token counts, and an evaluation harness that scores grounding and citation accuracy on every commit.',
    role: 'Design & Engineering',
    // Inferred from the project and the confirmed toolchain — unlike a date,
    // a wrong stack is visible and correctable at a glance.
    stack: ['Python', 'PyTorch', 'LangChain', 'Qdrant'],
    links: [{ label: 'GitHub', href: PROFILE }],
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
    stack: ['Python', 'LangChain', 'FastAPI', 'Docker'],
    links: [{ label: 'GitHub', href: PROFILE }],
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
    stack: ['TypeScript', 'ONNX Runtime', 'Web Speech API'],
    links: [{ label: 'GitHub', href: PROFILE }],
    sketch: 'ripple-matrix',
    theme: 'ink',
  },
];

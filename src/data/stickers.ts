/**
 * The six capability stickers on the home page. Each one has to be dragged
 * onto its own outline; dropping it opens a small panel with what it means
 * and the tools behind it (all taken from capabilities.ts and the projects).
 */

export type StickerIcon = 'search' | 'loop' | 'gauge' | 'shield' | 'hand' | 'stack';

export interface Sticker {
  id: string;
  /** Two short lines, set in the display face. */
  lines: [string, string];
  icon: StickerIcon;
  /** Badge colour behind the icon. */
  color: string;
  /** Resting tilt in degrees. */
  tilt: number;
  /** One sentence shown after the drop. */
  blurb: string;
  tools: string[];
}

export const stickers: Sticker[] = [
  {
    id: 'rag',
    lines: ['Retrieval', '& RAG'],
    icon: 'search',
    color: '#8ea8ff',
    tilt: -7,
    blurb: 'Answers grounded in the source, with the passage cited.',
    tools: ['LangChain', 'Pinecone', 'Qdrant', 'FAISS'],
  },
  {
    id: 'agents',
    lines: ['Agents &', 'tool calls'],
    icon: 'loop',
    color: '#e6ff80',
    tilt: 5,
    blurb: 'Loops that plan, call tools and ask before anything destructive.',
    tools: ['LangGraph', 'OpenAI API', 'Anthropic API'],
  },
  {
    id: 'evals',
    lines: ['LLM', 'evals'],
    icon: 'gauge',
    color: '#ffa9da',
    tilt: -4,
    blurb: 'A written definition of a wrong answer, before any building.',
    tools: ['Python', 'SQL', 'Scored runs'],
  },
  {
    id: 'audit',
    lines: ['AI code', 'audit'],
    icon: 'shield',
    color: '#ff6a3d',
    tilt: 8,
    blurb: 'Static analysis narrows, the model reasons, findings are ranked.',
    tools: ['GitHub App API', 'FastAPI', 'Redis'],
  },
  {
    id: 'assistive',
    lines: ['Assistive', 'AI'],
    icon: 'hand',
    color: '#cdb8ff',
    tilt: -9,
    blurb: 'On-device models for people a normal keyboard leaves out.',
    tools: ['Ollama', 'MediaPipe', 'Tkinter'],
  },
  {
    id: 'serving',
    lines: ['Serving', '& infra'],
    icon: 'stack',
    color: '#9be7c4',
    tilt: 6,
    blurb: 'Streaming APIs in containers, shipped through CI.',
    tools: ['FastAPI', 'Docker', 'AWS', 'CI/CD'],
  },
];

/**
 * Tech Stack and Skills are one section, not two.
 *
 * Two adjacent sections listing overlapping technologies is padding, and
 * padding is what makes portfolios look generic. Grouping by *what the tool is
 * for* also says more than an alphabetical wall of logos does.
 *
 * No proficiency levels, percentages, star ratings or bar charts — a
 * self-assessed skill meter is the single strongest generic-portfolio signal.
 */
export interface CapabilityGroup {
  title: string;
  items: string[];
}

// The strongest few from public/resume.pdf, not the whole list: what the
// resume summary leads with, and only tools a project on this site proves.
export const capabilities: CapabilityGroup[] = [
  {
    title: 'Languages',
    items: ['Python', 'SQL', 'JavaScript'],
  },
  {
    // RAG platform, Noesis
    title: 'LLMs & GenAI',
    items: ['RAG Pipelines', 'LangGraph', 'Vector Search (ChromaDB, FAISS)', 'Prompt Engineering'],
  },
  {
    // MuRIL language detection, embedding benchmarks
    title: 'ML & NLP',
    items: ['PyTorch', 'Hugging Face Transformers', 'Multilingual NLP', 'Embeddings'],
  },
  {
    // The Sentinel: FastAPI GitHub App, Redis queue, 537 tests
    title: 'Backend & Tools',
    items: ['FastAPI', 'Redis', 'Docker', 'pytest'],
  },
];

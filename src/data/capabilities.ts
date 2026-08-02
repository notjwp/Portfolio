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

export const capabilities: CapabilityGroup[] = [
  {
    title: 'Languages',
    items: ['Python', 'TypeScript', 'SQL'],
  },
  {
    title: 'Modeling',
    items: ['PyTorch', 'Hugging Face Transformers', 'scikit-learn'],
  },
  {
    title: 'LLM & Retrieval',
    items: [
      'LangChain',
      'LlamaIndex',
      'OpenAI API',
      'Anthropic API',
      'Pinecone',
      'Qdrant',
      'FAISS',
    ],
  },
  {
    title: 'Serving',
    items: ['FastAPI', 'Docker', 'REST & streaming'],
  },
  {
    title: 'Infrastructure',
    items: ['AWS', 'CI/CD', 'Observability'],
  },
];

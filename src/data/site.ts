/** The facts about Jeevan that the site uses outside the pictures. */
export const site = {
  name: 'Jeevan W Prakash',
  role: 'AI Engineer',
  tagline: 'Building the future with AI — one intelligent system at a time.',
  bio: 'Specialising in Generative AI, Machine Learning, Large Language Models, and scalable AI applications.',
  email: 'jeevanwp005@gmail.com',

  /**
   * Web3Forms access key for the contact form (web3forms.com). Public by
   * design, it only lets the form email you, so it is safe in client code.
   * Empty: the form opens Gmail with the message filled in.
   */
  contactFormKey: '',

  /** Keep in sync with `site` in astro.config.mjs. */
  url: 'https://notjxvn.vercel.app',

  resume: { label: 'Resume', href: '/resume' },
};

/** Third-party profile URLs only — the shape schema.org `sameAs` expects. */
export const profileUrls = [
  'https://github.com/notjwp',
  'https://www.linkedin.com/in/jeevan-w-prakash-77702b425/',
];

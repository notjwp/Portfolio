/**
 * Every user-facing string about Jeevan lives here. Components never hardcode
 * prose — edit this file to change the site's copy.
 */

export interface SocialLink {
  label: string;
  href: string;
  /** Open in a new tab. Never true for `mailto:` — it strands an empty tab. */
  newTab: boolean;
}

export interface ManifestoColumn {
  heading: string;
  body: string[];
}

export interface Site {
  name: string;
  /** Wordmark used in the HUD and the dot-matrix footer. */
  shortName: string;
  role: string;
  tagline: string;
  bio: string;
  email: string;
  location: string;
  /** IANA zone driving the live clock in the HUD and Contact. */
  timezone: string;
  /** Short zone label shown beside the clock. */
  timezoneLabel: string;
  available: boolean;
  /** Absolute origin. Drives metadataBase, canonical URLs and OG image paths. */
  url: string;
  socials: SocialLink[];
  resume: SocialLink;
  /** The site's only piece of argument-writing. See the note on the value. */
  manifesto: { title: string; columns: ManifestoColumn[] };
}

export const site: Site = {
  name: 'Jeevan W Prakash',
  shortName: 'JWP',
  role: 'AI Engineer',
  tagline: 'Building the future with AI — one intelligent system at a time.',
  bio: 'Specialising in Genertive AI, Machine Learning, Large Language Models, and scalable AI applications.',
  email: 'jeevanwp005@gmail.com',

  // ASSUMPTION: inferred, not stated. Correct both if wrong — they drive the
  // live clock in the HUD and the Contact bookend.
  location: 'India',
  timezone: 'Asia/Kolkata',
  timezoneLabel: 'IST',

  available: true,

  // Keep in sync with `site` in astro.config.mjs.
  url: 'https://notjxvn.com',

  socials: [
    { label: 'GitHub', href: 'https://github.com/notjwp', newTab: true },
    {
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/in/jeevan-w-prakash-77702b425/',
      newTab: true,
    },
    { label: 'Email', href: 'mailto:jeevanwp005@gmail.com', newTab: false },
  ],

  // Kept out of `socials` deliberately: it is an internal route, and the
  // JSON-LD `sameAs` must only contain third-party profile URLs.
  resume: { label: 'Resume', href: '/resume', newTab: true },

  /**
   * This should read like someone with a position, not a summary of the
   * sections around it. First person, because it is the one place on the site
   * that is a voice rather than a spec.
   */
  manifesto: {
    title: 'Intelligence, Engineered',
    columns: [
      {
        heading: 'Practice',
        body: [
          'I ship the whole path: ingestion, retrieval, prompting, evaluation, the service that answers and the interface where someone finally reads it. Splitting that path between people is where most of the quality leaks out.',
          'So the decisions that matter are rarely the model: how documents are split, what gets ranked first, what the system says when it does not know. Those set the ceiling, and no upgrade rescues a system that answered them badly.',
        ],
      },
      {
        heading: 'Method',
        body: [
          'Measure first. If I cannot describe what a wrong answer looks like across fifty real examples, I do not understand the problem well enough to choose a model for it, and everything after that is guesswork wearing a benchmark.',
          'Then take the cheapest thing that clears the bar: a rule before a model, retrieval before fine-tuning, a small model before a large one. Let measured failure argue for the next step up — complexity added on speculation never gets removed.',
        ],
      },
      {
        heading: 'Belief',
        body: [
          'Models are material, not magic. They have grain, tolerances and failure modes like any other material, and the engineering is in knowing them well enough to build something that holds.',
          'The interesting frontier is not capability, it is reliability. Anything can be made to work in a screenshot. Making it hold under real input, for real people, is the whole job.',
        ],
      },
    ],
  },
};

/** Third-party profile URLs only — the shape schema.org `sameAs` expects. */
export const profileUrls = site.socials
  .filter((s) => s.href.startsWith('http'))
  .map((s) => s.href);

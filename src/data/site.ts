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
          'I build systems that use machine learning, not demos that showcase it. The distinction matters: a demo has to work once, in front of an audience. A system has to work on the inputs nobody anticipated.',
          'Most of the work is not modelling. It is retrieval, evaluation, failure modes, and the plumbing that decides whether any of the modelling ever reaches a user.',
        ],
      },
      {
        heading: 'Method',
        body: [
          'Start from the failure. Before a model is chosen I want to know what wrong looks like, how it gets detected, and what it costs. An evaluation harness written after launch measures nothing but relief.',
          'Then narrow. Rules before inference, retrieval before fine-tuning, the smallest model that clears the bar. Reaching for scale first is how a project becomes expensive and unexplainable at the same time.',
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

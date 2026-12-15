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
  /**
   * Web3Forms access key for the contact form (web3forms.com). Public by
   * design, it only lets the form email you, so it is safe in client code.
   * Empty: the form falls back to drafting the email in the visitor's app.
   */
  contactFormKey: string;
  /** Absolute origin. Drives metadataBase, canonical URLs and OG image paths. */
  url: string;
  socials: SocialLink[];
  resume: SocialLink;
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

  // Paste the key Web3Forms emails you; empty keeps the email-app fallback.
  contactFormKey: '',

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
};

/** Third-party profile URLs only — the shape schema.org `sameAs` expects. */
export const profileUrls = site.socials
  .filter((s) => s.href.startsWith('http'))
  .map((s) => s.href);

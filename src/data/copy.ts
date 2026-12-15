/**
 * Every joke, headline and label on the site lives here, so changing the
 * voice never means opening a component. Facts about Jeevan (name, links,
 * bio, manifesto) stay in site.ts; facts about the work stay in projects.ts.
 */

export const copy = {
  cta: { idle: 'Say hello', hover: 'Prompt me →' },

  loader: { enter: 'Enter' },

  hero: {
    /** Four lines. `active` is the one lit when nothing is hovered. */
    lines: ['MODELS ARE MATERIAL.', 'AI ENGINEER, END TO END.', 'RELIABILITY IS THE JOB.', 'JEEVAN W PRAKASH'],
    active: 1,
    sticker: {
      ring: 'Gravity is a feature · Gravity is a feature · ',
      idle: 'Click me',
      fallen: 'Put it back',
    },
  },

  plotTwist: {
    headline: 'THE MODEL IS RARELY THE INTERESTING PART.',
    receiptTitle: 'ABOUT ME',
    button: 'Read the full log',
  },

  bridge: {
    /** The arrow is drawn as a glyph between the two halves. */
    before: 'I BUILD AI THAT HOLDS UP UNDER REAL INPUT',
    after: 'FOR REAL PEOPLE.',
  },

  stickers: {
    hint: 'Drag and drop',
    target: 'Drop it here',
  },

  work: {
    marquee: 'MY TRAINING DATA',
    cursor: 'Click to inspect',
    button: 'View all work',
  },

  steps: {
    headline: 'HOW I SHIP AI WITHOUT SHIPPING HALLUCINATIONS.',
    button: 'About me',
    /**
     * Each part is [text, weight]: 's' is the small connective word, 'b' the
     * bold one. `href` turns the bold words into a link.
     */
    items: [
      { label: 'Step 1', parts: [['First,', 's'], ['write down', 'b'], ['what a', 's'], ['wrong answer', 'b'], ['looks like', 's']] },
      { label: 'Step 2', parts: [['Then', 's'], ['the cheapest thing', 'b'], ['that', 's'], ['clears the bar', 'b']] },
      { label: 'Step 3', parts: [['Build it', 's'], ['end to end', 'b'], ['from', 's'], ['ingestion', 'b'], ['to', 's'], ['interface', 'b']] },
      { label: 'Extra step', parts: [['Read', 's'], ['the code', 'b'], ['on', 's'], ['GitHub', 'b']], href: 'https://github.com/notjwp' },
      { label: 'Future step', parts: [['Next up:', 's'], ['your problem', 'b']], href: '/contact' },
    ],
  },

  about: {
    /** `{name}` is replaced with Jeevan's full name. */
    title: "HI, I'M {name}. I MAKE MODELS BEHAVE.",
    toolbox: 'THE TOOLBOX',
  },

  contact: {
    title: 'SAY HELLO.',
    sub: 'Building something with models in it? Tell me what a wrong answer would look like and we can start from there.',
    copy: 'Copy email',
    copied: 'Copied',
    send: 'Send message',
    sending: 'Sending…',
    /* `direct`: the form posts to Web3Forms and lands in the inbox.
       `mail`: no form key set, so Send drafts it in the visitor's email app. */
    direct: {
      hover: 'Off it goes →',
      note: 'Goes straight to my inbox.',
      sent: "Sent. It's in my inbox now, and I'll write back to the email you gave me.",
      failed: "That didn't go through. Give it another go, or write to",
    },
    mail: {
      hover: 'Opens your email app →',
      note: 'Opens your own email app with all of this filled in.',
      sent: 'Your email app should be opening with this drafted. Nothing happened? Write to',
    },
    placeholders: {
      name: 'Whatever your friends call you',
      email: 'you@somewhere.nice',
      subject: 'A bot that stops making stuff up',
      message: 'Spill it. Half-baked ideas are welcome here, no prompt engineering required.',
    },
  },

  notFound: {
    title: 'THIS PAGE WAS A HALLUCINATION.',
    sub: 'Confidently linked, never existed.',
    button: 'Back to ground truth',
  },

  footer: {
    headline: ['END OF CONTEXT WINDOW.', 'YOUR TURN TO PROMPT.'],
  },

  /** Shown in order, one per fast scroll, then the last one repeats. */
  toasts: [
    { title: 'Easy there.', body: "You're hitting my rate limit." },
    { title: '429', body: 'Too many scrolls. Retry after a breath.' },
    { title: 'Fine.', body: 'Backing off exponentially.' },
  ],

  status: {
    /** Hours are IST, 24h. The first matching slot wins. */
    schedule: [
      { from: 0, to: 7, verb: 'is asleep', until: 7 },
      { from: 7, to: 10, verb: 'is reading papers', until: 10 },
      { from: 10, to: 13, verb: 'is building', until: 13 },
      { from: 13, to: 14, verb: 'is at lunch', until: 14 },
      { from: 14, to: 19, verb: 'is shipping', until: 19 },
      { from: 19, to: 22, verb: 'is running evals', until: 22 },
      { from: 22, to: 24, verb: 'is debugging', until: 24 },
    ],
  },
} as const;

/**
 * The words you can click or fill in. Everything printed on the posters
 * themselves is lettering, part of their pictures (see README.md). Facts about
 * Jeevan are in site.ts, facts about the work in projects.ts.
 */
export const copy = {
  /** For a phone that is held upright. */
  turn: { title: 'Turn your phone', sub: 'These posters are wide.' },
  /** The coin with the lyre. `file` is in public/, and without it there is no coin, see Music.astro. */
  music: { label: 'Music', file: 'music.mp3', title: 'These Ends', by: 'sometimes jah' },
  contact: {
    title: 'SAY HELLO.',
    sub: 'Building something with models in it? Tell me what a wrong answer would look like and we can start from there.',
    copy: 'Copy email',
    copied: 'Copied',
    send: 'Send message',
    sending: 'Sending…',
    back: 'Back',
    fields: {
      name: 'Your name',
      email: 'Your email',
      subject: 'What are you building?',
      message: 'Message',
    },
    /* `direct`: the form posts to Web3Forms and lands in the inbox.
       `mail`: no form key set, so Send opens Gmail with everything filled in. */
    direct: {
      note: 'Goes straight to my inbox.',
      sent: "Sent. It's in my inbox now, and I'll write back to the email you gave me.",
      failed: "That didn't go through. Give it another go, or write to",
    },
    mail: {
      note: 'Opens Gmail with all of this filled in.',
      sent: 'Gmail should be opening with this drafted. Nothing happened? Write to',
      failed: '',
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
} as const;

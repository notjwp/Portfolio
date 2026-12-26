/**
 * What is printed on the text half of each poster, for the sheets a phone
 * shows instead of it (Leaf.astro). Title, kind, text, tools and links come
 * from projects.ts; this is the rest, word for word as on the posters.
 */
export interface Words {
  /** The one line in Old English. Its first letter is the large one. */
  open: string;
  /** Under the title. */
  note?: { word: string; text: string };
  fig: string;
  /** For people who cannot see the engraving. */
  alt: string;
  numbers: [string, string][];
  box: {
    title: string;
    where: string;
    /** line: a plain one   said: what someone typed   hit: the highlighted one */
    rows?: { text: string; tag?: string; kind?: 'said' | 'hit'; lang?: string; no?: number }[];
    /** The keyboard has a picture of itself here. */
    keys?: { typed: string; offered: string[]; rows: string[]; lit: number; held: string };
    foot?: string;
  };
}

export const words: Record<string, Words> = {
  chatbot: {
    open: 'Ask in thine own tongue, and it shall search in all seven.',
    fig: 'Seven travellers, seven languages, one library.',
    alt: 'Engraving: seven travellers from seven countries stand in a library full of scrolls. One man on a ladder holds up the right one.',
    numbers: [
      ['7', 'languages, every answer with its source'],
      ['40,480', 'documents searched'],
      ['0.90', 'right passage found in the top five'],
      ['0.29 to 0.77', 'the same, for Hindi typed in English letters'],
      ['0.99', 'Kannada recognised, no outside service'],
    ],
    box: {
      title: 'Asked one way, searched another',
      where: 'one question',
      rows: [
        { text: 'do cats pay rent?', tag: 'as typed', kind: 'said' },
        { text: '猫要交房租吗?', tag: 'as searched', lang: 'zh' },
        { text: 'cat-lease.pdf', tag: 'found' },
        { text: 'the cat owns the building', tag: 'page 2', kind: 'hit' },
      ],
      foot: 'No. The cat owns the building. [1]',
    },
  },
  sentinel: {
    open: 'Let no change pass into Main unread.',
    fig: 'They came from behind. Argus saw them anyway.',
    alt: 'Engraving: Argus from behind, his cloak covered in open eyes, sits on a rock at night while five snakes crawl towards him.',
    numbers: [
      ['537', 'tests in the suite'],
      ['91%', 'branch coverage'],
      ['1', 'LLM call per review'],
      ['4', 'checks in one pass'],
      ['3', 'retries at most'],
    ],
    box: {
      title: 'The bug it caught',
      where: 'app/routes/users.py',
      rows: [
        { no: 41, text: 'def get_user(request):' },
        { no: 42, text: '  uid = request.args["id"]' },
        { no: 43, text: '  q = f"SELECT * FROM users WHERE id = {uid}"', tag: 'high', kind: 'hit' },
        { no: 44, text: '  return db.execute(q)' },
      ],
      foot: 'Request input reaches a SQL string unescaped. Fix: use a parameterised query.',
    },
  },
  keyboard: {
    open: 'Thine eye shall be a hand, and thy voice a hand also.',
    fig: 'Hephaestus and the helpers he made.',
    alt: 'Engraving: the smith Hephaestus walks through his forge, held up on both sides by the mechanical women he built to help him.',
    numbers: [
      ['3', 'ways in: hand, eye or voice'],
      ['3', 'words offered at every key press'],
      ['2', 'words remembered, enough to guess the next one'],
      ['1.5 s', 'or less back to the mouse, any time you want it'],
      ['0', 'words sent online, it all runs on your machine'],
    ],
    box: {
      title: 'One row lit, one key held',
      where: 'on-device',
      keys: { typed: 'turn on the l', offered: ['light', 'lamp', 'laptop'], rows: ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'], lit: 1, held: 'L' },
    },
  },
  noesis: {
    open: 'Speak the goal in plain words, and it sets to work.',
    note: { word: 'ΝΟΗΣΙΣ', text: 'Greek: the mind at work. Here, a personal agent that does real work on your own computer.' },
    fig: 'Clotho spins, Lachesis measures, Atropos cuts.',
    alt: 'Engraving: the three Fates. One holds the distaff, one measures the thread, one cuts it with shears.',
    numbers: [
      ['15/18', 'real bugs fixed, six open source repos'],
      ['30/30', 'unseen test tasks completed'],
      ['0', 'wrong blocks in 6,886 replayed commands'],
      ['37/40', 'reworded questions recalled'],
      ['5', 'kinds of tool it can use'],
    ],
    box: {
      title: 'One goal, three calls, three verdicts',
      where: 'noesis',
      rows: [
        { text: 'clear out my downloads folder', kind: 'said' },
        { text: 'list_dir ~/Downloads', tag: 'pass' },
        { text: 'delete 14 old installers', tag: 'ask' },
        { text: 'rm -rf /', tag: 'refused', kind: 'hit' },
      ],
      foot: 'One change per cycle: kept if a number moved, reverted and logged if it did not.',
    },
  },
};

/** The short text about Jeevan starts with this, as on his poster. Then comes the bio from site.ts, then the summary of the résumé. */
export const about = {
  before: 'I build AI that holds up under real input for real people.',
  after: 'Experienced in developing AI-powered applications, autonomous agents, and backend services using Python, with hands-on work in semantic search, vector databases, and multilingual NLP.',
};

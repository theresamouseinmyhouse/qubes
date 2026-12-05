// QUBES Story Starters: the logic behind the page, with no DOM access.
// Picks are plain random numbers from the browser. No AI, no server.

// Each card is a list of columns; one roll picks one line from each column's table.
export const CARDS = {
  p: ['place-words', 'places'],
  n: ['names', 'roles', 'wants'],
  h: ['hooks'],
  t: ['twists'],
};

export const TABLE_FILES = Object.values(CARDS).flat().map((name) => `${name}.txt`);

// Lines in twists.txt start with one of these tags, e.g. "harder: A gust of wind…"
const TWIST_LABELS = {
  harder: 'It Gets Harder',
  'step-in': 'Someone Steps In',
  cost: 'It Costs Something',
};

// One entry per line; blank lines and "# comments" are skipped.
export function parseTable(text) {
  return text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
}

export function parseTwist(line) {
  const m = line.match(/^([a-z-]+):\s*(.+)$/);
  if (!m || !(m[1] in TWIST_LABELS)) return null;
  return { label: TWIST_LABELS[m[1]], text: m[2] };
}

export function makeRandom() {
  const buf = new Uint32Array(1);
  return () => {
    crypto.getRandomValues(buf);
    return buf[0] / 2 ** 32;
  };
}

// Hands out every index once, in a shuffled order, then reshuffles.
// The first pick after a reshuffle never repeats the last one.
export class Bag {
  constructor(size, rand) {
    this.size = size;
    this.rand = rand;
    this.order = [];
    this.last = -1;
  }

  next() {
    if (this.order.length === 0) this.refill();
    this.last = this.order.pop();
    return this.last;
  }

  // A result shown from a link: treat i as just picked, so the next roll differs.
  seed(i) {
    this.refill();
    this.last = i;
    if (this.size > 1) this.order = this.order.filter((x) => x !== i);
  }

  refill() {
    const a = Array.from({ length: this.size }, (_, i) => i);
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    // order is consumed from the end; keep the last pick from coming straight back.
    if (a.length > 1 && a[a.length - 1] === this.last) [a[0], a[a.length - 1]] = [a[a.length - 1], a[0]];
    this.order = a;
  }
}

// What a card shows for the picked line numbers: a title, plus an optional sub line or label.
export function describe(t, card, idx) {
  const [a, b, c] = CARDS[card].map((name, k) => t[name][idx[k]]);
  switch (card) {
    case 'p': return { title: `${a} ${b}` };
    case 'n': return { title: `${a} the ${b}`, sub: `Wants ${c}.` };
    case 'h': return { title: a };
    case 't': {
      const { label, text } = parseTwist(a);
      return { label, title: text };
    }
  }
}

// ?p=3.17&n=5.2.40&h=22&t=4 (0-based line numbers, one per column)
export function encodeState(state) {
  return Object.keys(CARDS).map((card) => `${card}=${state[card].join('.')}`).join('&');
}

// A card whose value isn't one whole number per column, inside its table, is left out (and rolled fresh).
export function decodeState(search, t) {
  const q = new URLSearchParams(search);
  const state = {};
  for (const [card, columns] of Object.entries(CARDS)) {
    const parts = (q.get(card) ?? '').split('.');
    if (parts.length !== columns.length) continue;
    const ok = parts.every((v, k) => /^\d+$/.test(v) && Number(v) < t[columns[k]].length);
    if (ok) state[card] = parts.map(Number);
  }
  return state;
}

// Story Starters page: loads the tables, rolls, and keeps the link in step.
import {
  CARDS, TABLE_FILES, parseTable, makeRandom, Bag, describe, encodeState, decodeState,
} from './generator.js';

const $ = (id) => document.getElementById(id);

async function loadTables() {
  const entries = await Promise.all(TABLE_FILES.map(async (file) => {
    const res = await fetch('tables/' + file);
    if (!res.ok) throw new Error(`${file}: ${res.status}`);
    const rows = parseTable(await res.text());
    if (rows.length === 0) throw new Error(`${file} is empty`);
    return [file.replace('.txt', ''), rows];
  }));
  return Object.fromEntries(entries);
}

function start(t) {
  const rand = makeRandom();
  // One bag per column, so each column works through its whole list before repeating.
  const bags = Object.fromEntries(Object.entries(CARDS).map(([card, columns]) =>
    [card, columns.map((name) => new Bag(t[name].length, rand))]));
  const roll = (card) => bags[card].map((bag) => bag.next());

  const state = decodeState(location.search, t);
  for (const card of Object.keys(CARDS)) {
    // A card shown from a link tells its bags, so the first re-roll shows something new.
    if (state[card]) state[card].forEach((i, k) => bags[card][k].seed(i));
    else state[card] = roll(card);
  }

  function render() {
    for (const card of Object.keys(CARDS)) {
      const { title, sub = '', label = '' } = describe(t, card, state[card]);
      $(`out-${card}`).textContent = title;
      const subEl = $(`out-${card}-sub`);
      if (subEl) subEl.textContent = sub;
      const labelEl = $(`out-${card}-label`);
      if (labelEl) labelEl.textContent = label;
    }
    history.replaceState(null, '', '?' + encodeState(state));
    $('link-box').hidden = true;
  }

  document.querySelectorAll('[data-roll]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state[btn.dataset.roll] = roll(btn.dataset.roll);
      render();
    });
  });
  $('roll-all').addEventListener('click', () => {
    for (const card of Object.keys(CARDS)) state[card] = roll(card);
    render();
  });

  render();
  // The page starts showing the "didn't load" note, in case this script never runs.
  $('load-error').hidden = true;
  $('cards').hidden = false;
  $('actions').hidden = false;
}

function setupCopy() {
  const btn = $('copy-link');
  const showBox = () => {
    const box = $('link-box');
    box.value = location.href;
    box.hidden = false;
    box.focus();
    box.select();
  };
  btn.addEventListener('click', async () => {
    try {
      if (!navigator.clipboard) throw new Error('no clipboard');
      await navigator.clipboard.writeText(location.href);
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = 'Copy link'; }, 2000);
    } catch {
      showBox();
    }
  });
}

loadTables().then((t) => {
  setupCopy();
  start(t);
}).catch((err) => {
  console.error('Story Starters:', err);
  $('cards').hidden = true;
  $('actions').hidden = true;
  $('load-error').hidden = false;
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseTable, parseTwist, TABLE_FILES } from '../ideas/generator.js';

const load = (f) => parseTable(readFileSync(new URL('../ideas/tables/' + f, import.meta.url), 'utf8'));
const tables = Object.fromEntries(TABLE_FILES.map((f) => [f.replace('.txt', ''), load(f)]));

const MIN = {
  'place-words': 40, places: 50, names: 60, roles: 40, wants: 50,
  hooks: 60, twists: 90,
};

// From QUBES Rulebook 2 (the current Rulebook 3 has no idea tables, but these still fit it).
const BOOK = {
  'place-words': ['Floating', 'Underground', 'Bouncy', 'Upside-Down', 'Giant', 'Musical', 'Cozy', 'Clockwork', 'Foggy', 'Sparkly'],
  places: ['Treehouse', 'Harbor', 'Bakery', 'Train Station', 'Island', 'Library', 'Mountain', 'Park', 'Submarine', 'Farm'],
  roles: ['Baker', 'Lighthouse Keeper', 'Ferry Captain', 'Gardener', 'Train Conductor', 'Janitor', 'Musician', 'Painter'],
  wants: ['someone to taste the new cake', 'a friend to share stories', 'to leave on time', 'someone to notice the flowers',
    'to find the lost ticket', 'a quiet place to nap', 'to join the party', 'to find where the music is coming from',
    'an audience for the big show', 'to find the missing paintbrush'],
  hooks: [
    'A parade float lost a wheel in the middle of the road.',
    'The key to the party box is missing, and there are muddy tracks.',
    'A shy baby animal is stuck up high, away from its family.',
    "A gust of wind blew everyone's hats onto the roofs.",
    'The drawbridge is stuck halfway up, with guests waiting on the other side.',
    'Someone mixed up all the labels on the jam jars.',
    "A giant, harmless bubble trapped the town's favorite statue.",
    'The music box that wakes everyone up is playing faster and faster.',
  ],
};

const TITLE = ['place-words', 'places', 'names', 'roles'];
const twistTexts = () => tables.twists.map((r) => parseTwist(r)?.text ?? r);
const SCARY = ['die', 'dead', 'kill', 'blood', 'monster', 'scary', 'gun', 'weapon', 'hurt', 'injured', 'hate', 'stupid'];

test('every table exists, has entries, and no duplicates', () => {
  for (const [name, rows] of Object.entries(tables)) {
    assert.ok(rows.length > 0, name);
    const lower = rows.map((r) => r.toLowerCase());
    const dupes = lower.filter((r, i) => lower.indexOf(r) !== i);
    assert.deepEqual(dupes, [], `${name} duplicates`);
  }
});

test('table sizes meet the draft minimums', () => {
  for (const [name, min] of Object.entries(MIN)) {
    assert.ok(tables[name].length >= min, `${name}: ${tables[name].length} < ${min}`);
  }
});

test('rulebook entries are included', () => {
  for (const [name, rows] of Object.entries(BOOK)) {
    const missing = rows.filter((r) => !tables[name].includes(r));
    assert.deepEqual(missing, [], `${name} missing book entries`);
  }
});

test('formats', () => {
  for (const name of TITLE) {
    const bad = tables[name].filter((r) => !r.split(/[\s-]+/).every((w) => /^[A-Z]/.test(w)));
    assert.deepEqual(bad, [], `${name} not Title Case`);
  }
  const badWants = tables.wants.filter((r) => !/^[a-z]/.test(r) || /[.!?]$/.test(r));
  assert.deepEqual(badWants, [], 'wants format');
  const ends = (r) => /[.!?]["”]?$/.test(r);
  assert.deepEqual(tables.hooks.filter((r) => !ends(r)), [], 'hooks must end in . ! or ?');
  assert.deepEqual(twistTexts().filter((r) => !ends(r)), [], 'twists must end in . ! or ?');
  for (const [name, rows] of Object.entries(tables)) {
    const bad = rows.filter((r) => /[{}<>]/.test(r));
    assert.deepEqual(bad, [], `${name} has tokens or markup`);
  }
});

test('no scary words', () => {
  const re = new RegExp(`\\b(${SCARY.join('|')})\\b`, 'i');
  for (const [name, rows] of Object.entries(tables)) {
    const bad = rows.filter((r) => re.test(r));
    assert.deepEqual(bad, [], `${name} scary words`);
  }
});

// Twists must fit almost any scene (indoors, underwater, in space), so no props or weather
// they assume, and no "stranger" helping kids.
test('twists assume no specific props, weather, or strangers', () => {
  const re = /\b(hill|map|page|hat|guard|password|table|snow|rain|door|path|stranger|grumpy one|button)\b/i;
  assert.deepEqual(twistTexts().filter((r) => re.test(r)), [], 'twists assume a prop or setting');
});

test('every twist has a type tag, and each type has at least 30', () => {
  assert.deepEqual(tables.twists.filter((r) => !parseTwist(r)), [], 'untagged twists');
  for (const label of ['It Gets Harder', 'Someone Steps In', 'It Costs Something']) {
    const n = tables.twists.filter((r) => parseTwist(r)?.label === label).length;
    assert.ok(n >= 30, `${label}: ${n}`);
  }
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CARDS, TABLE_FILES, parseTable, parseTwist, Bag, describe, encodeState, decodeState,
} from '../ideas/generator.js';

const three = (prefix) => [`${prefix} A`, `${prefix} B`, `${prefix} C`];
const t = {
  'place-words': three('Word'),
  places: three('Place'),
  names: three('Name'),
  roles: three('Role'),
  wants: three('want'),
  hooks: three('Hook'),
  twists: ['harder: Wind!', 'step-in: Who helps?', 'cost: It works, but.'],
};

test('every table file belongs to a card', () => {
  assert.deepEqual(Object.keys(CARDS), ['p', 'n', 'h', 't']);
  assert.deepEqual(TABLE_FILES, ['place-words.txt', 'places.txt', 'names.txt', 'roles.txt', 'wants.txt', 'hooks.txt', 'twists.txt']);
});

test('parseTable strips CRLF', () => {
  assert.deepEqual(parseTable('# c\r\nFoggy\r\n\r\n  Bouncy \r\n'), ['Foggy', 'Bouncy']);
});

test('parseTwist reads the type tag', () => {
  assert.deepEqual(parseTwist('step-in: Who can help?'), { label: 'Someone Steps In', text: 'Who can help?' });
  assert.equal(parseTwist('Who can help?'), null);
  assert.equal(parseTwist('later: Soon.'), null);
});

test('Bag covers every index before repeating', () => {
  const bag = new Bag(5, Math.random);
  const first = Array.from({ length: 5 }, () => bag.next()).sort();
  assert.deepEqual(first, [0, 1, 2, 3, 4]);
});

test('Bag never repeats across reshuffle', () => {
  for (const size of [2, 5]) {
    const bag = new Bag(size, Math.random);
    let prev = bag.next();
    for (let k = 0; k < 200; k++) {
      const cur = bag.next();
      assert.notEqual(cur, prev, `size ${size}, call ${k}`);
      prev = cur;
    }
  }
});

test('Bag size 1', () => {
  const bag = new Bag(1, Math.random);
  for (let k = 0; k < 5; k++) assert.equal(bag.next(), 0);
});

test('Bag seeded from a link never repeats the shown index first', () => {
  for (let k = 0; k < 200; k++) {
    const bag = new Bag(3, Math.random);
    bag.seed(1);
    assert.notEqual(bag.next(), 1);
  }
});

test('describe each card', () => {
  const tt = {
    'place-words': ['Foggy', 'Cozy'], places: ['Bakery', 'Park'],
    names: ['Jennifer'], roles: ['Mail Carrier'], wants: ['to find the lost ticket'],
    hooks: ['The bridge is stuck.'],
    twists: ['cost: It works, but your shoes are wet.'],
  };
  assert.deepEqual(describe(tt, 'p', [0, 1]), { title: 'Foggy Park' });
  assert.deepEqual(describe(tt, 'n', [0, 0, 0]), { title: 'Jennifer the Mail Carrier', sub: 'Wants to find the lost ticket.' });
  assert.deepEqual(describe(tt, 'h', [0]), { title: 'The bridge is stuck.' });
  assert.deepEqual(describe(tt, 't', [0]), { label: 'It Costs Something', title: 'It works, but your shoes are wet.' });
});

test('encodeState writes one dotted list per card', () => {
  assert.equal(encodeState({ p: [1, 2], n: [2, 0, 1], h: [2], t: [1] }), 'p=1.2&n=2.0.1&h=2&t=1');
});

test('encodeState round-trips', () => {
  const s = { p: [1, 2], n: [2, 0, 1], h: [2], t: [1] };
  assert.deepEqual(decodeState('?' + encodeState(s), t), s);
});

test('decodeState drops bad cards', () => {
  assert.deepEqual(decodeState('?p=1.99&n=0.1.2&h=x&t=1.1', t), { n: [0, 1, 2] });
  assert.deepEqual(decodeState('?n=0.0.0.0.0', t), {});
  assert.deepEqual(decodeState('', t), {});
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../ideas/index.html', import.meta.url), 'utf8');
const tag = (id) => html.match(new RegExp(`<[^>]*id="${id}"[^>]*>`))[0];

// If the script never runs (file://, a 404, an old browser), the page must still say so.
test('load-error shows by default; cards and actions start hidden', () => {
  assert.doesNotMatch(tag('load-error'), /\bhidden\b/);
  assert.match(tag('cards'), /\bhidden\b/);
  assert.match(tag('actions'), /\bhidden\b/);
});

test('home page has a visible Story Starters button and nav link', () => {
  const home = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(home, /<a class="btn[^"]*" href="ideas\/">/);
  assert.match(home, /<nav[\s\S]*href="ideas\/"[\s\S]*<\/nav>/);
});

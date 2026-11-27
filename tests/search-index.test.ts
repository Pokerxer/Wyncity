import { test } from 'node:test';
import assert from 'node:assert/strict';
import { suggest, suggestionRows, type SearchIndex } from '../src/lib/search-index';

const index: SearchIndex = {
  names: ['Château Rosé', 'Ceres Guava', 'The Famous Grouse', 'Carillonade Merlot', 'Léon Launois Brut'],
  types: ['Wine', 'Spirit', 'Juice'],
};

test('live metadata suggestions match reordered words, origins, flavours and sizes', () => {
  const enriched = { ...index, products: [{ name: 'Château Rosé', origin: 'France', type: 'Wine', flavors: ['stone_fruit'], sizes: ['75cl'], imageUrl: 'https://example.com/bottle.jpg' }] };
  assert.deepEqual(suggest(enriched, 'france rose').map(row => row.value), ['Château Rosé']);
  assert.deepEqual(suggest(enriched, 'fruit 75cl').map(row => row.value), ['Château Rosé']);
  assert.equal(suggestionRows(enriched, 'france', [])[0].product?.origin, 'France');
  assert.deepEqual(suggest(enriched, 'unknown france'), []);
});

test('typeahead folds accents and case before matching', () => {
  assert.deepEqual(suggest(index, '  ROSÉ  ').map(row => row.value), ['Château Rosé']);
  assert.deepEqual(suggest(index, 'leon').map(row => row.value), ['Léon Launois Brut']);
  assert.deepEqual(suggest(index, 'BRUT').map(row => row.value), ['Léon Launois Brut']);
});

test('a name starting with the term outranks a word starting with it, which outranks a bare substring', () => {
  assert.deepEqual(suggest(index, 'car').map(row => row.value), ['Carillonade Merlot'], 'prefix');
  assert.deepEqual(suggest(index, 'grouse').map(row => row.value), ['The Famous Grouse'], 'word start');
  assert.deepEqual(suggest(index, 'ava').map(row => row.value), ['Ceres Guava'], 'substring');
  // "ava" also occurs inside nothing else, so the weaker rank is still correct.
  assert.equal(suggest(index, 'guav')[0].value, 'Ceres Guava');
});

test('a closer match outranks a nearer one even when that means a drink type wins', () => {
  const mixed: SearchIndex = { names: ['Sunset Spirit'], types: ['Spirit'] };
  // The type starts with the term, the bottle only matches on its second word.
  assert.deepEqual(suggest(mixed, 'spirit').map(row => row.kind), ['type', 'bottle']);
  // At equal quality the bottle leads, so a specific match beats a category.
  const tied: SearchIndex = { names: ['Ruby Red'], types: ['Deep Red'] };
  assert.deepEqual(suggest(tied, 'red').map(row => row.value), ['Ruby Red', 'Deep Red']);
});

test('typeahead stays quiet without a query, caps results, and never repeats a bottle already listed as a type', () => {
  assert.deepEqual(suggest(index, ''), []);
  assert.deepEqual(suggest(index, '   '), []);
  assert.equal(suggest(index, 'e', 2).length, 2);
  assert.equal(suggest(index, 'e', 0).length, 0);
  const duplicated: SearchIndex = { names: ['Wine'], types: ['wine'] };
  assert.deepEqual(suggest(duplicated, 'wine').map(row => row.value), ['Wine']);
});

test('the console shows suggestions while typing, recent searches when empty, and nothing when a query matches nothing', () => {
  const recent = ['merlot', 'guava'];
  assert.deepEqual(suggestionRows(index, 'guav', recent).map(row => row.kind), ['bottle']);
  assert.deepEqual(suggestionRows(index, '', recent), [
    { value: 'merlot', kind: 'recent' },
    { value: 'guava', kind: 'recent' },
  ]);
  assert.deepEqual(suggestionRows(index, 'zzz', recent), []);
  assert.deepEqual(suggestionRows(index, '', recent, 1), [{ value: 'merlot', kind: 'recent' }]);
});

test('suggestions carry no price, stock or availability, so the server stays the only source of money', () => {
  for (const row of suggest(index, 'e')) {
    assert.deepEqual(Object.keys(row).sort(), ['kind', 'value']);
  }
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clearRecentSearches, readRecentSearches, rememberSearch } from '../src/lib/recent-searches';

function memory(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial));
  const api = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  };
  return { api, raw: () => store.get('wyn-city:recent-searches') };
}

const blocked = {
  getItem: () => {
    throw new Error('denied');
  },
  setItem: () => {
    throw new Error('denied');
  },
  removeItem: () => {
    throw new Error('denied');
  },
};

test('recent searches read back in order, ignore rubbish and fold accents when de-duplicating', () => {
  const { api } = memory({ 'wyn-city:recent-searches': JSON.stringify(['Rosé', 'wine', 'Rosé', '', 42, null]) });
  assert.deepEqual(readRecentSearches(api), ['Rosé', 'wine']);
  assert.deepEqual(readRecentSearches(memory().api), []);
  assert.deepEqual(readRecentSearches(memory({ 'wyn-city:recent-searches': 'not json' }).api), []);
});

test('remembering a search leads the list, keeps it bounded to six and survives unavailable storage', () => {
  const { api } = memory();
  assert.deepEqual(rememberSearch('  merlot  ', api), ['merlot']);
  assert.deepEqual(rememberSearch('WINE', api), ['WINE', 'merlot']);
  assert.deepEqual(rememberSearch('rosé', api).length, 3);
  assert.deepEqual(rememberSearch('ROSÉ', api), ['ROSÉ', 'WINE', 'merlot']);
  for (const term of ['a', 'b', 'c', 'd', 'f']) rememberSearch(term, api);
  assert.equal(readRecentSearches(api).length, 6);
  assert.deepEqual(rememberSearch('', api), readRecentSearches(api));
  assert.deepEqual(readRecentSearches(blocked), []);
  assert.deepEqual(rememberSearch('x', blocked), ['x']);
  clearRecentSearches(blocked);
  clearRecentSearches(api);
  assert.deepEqual(readRecentSearches(api), []);
});
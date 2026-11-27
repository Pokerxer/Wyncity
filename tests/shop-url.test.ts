import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  defaultShopState,
  parseShopState,
  shopQuery,
  shopStateDefaults,
} from '../src/lib/shop-url';

test('default state round-trips to an empty query and reports defaults', () => {
  const state = defaultShopState();
  assert.equal(shopQuery(state), '');
  assert.equal(shopStateDefaults(state), true);
  assert.deepEqual(parseShopState(''), state);
});

test('every filter facet round-trips through the query string', () => {
  const state = {
    filters: {
      categories: ['wine', 'spirit'],
      origins: ['France'],
      flavors: ['citrus, tropical'],
      sizes: ['75cl'],
      minPrice: 5000,
      maxPrice: 25000,
      abv: { min: 12, max: 15 },
      inStock: true,
    },
    search: 'merlot',
    sort: 'price-high' as const,
  };
  const query = shopQuery(state);
  assert.deepEqual(parseShopState(query), state);
  assert.equal(shopStateDefaults(state), false);
});

test('values containing commas survive because lists repeat the key', () => {
  const parsed = parseShopState('?flavor=citrus%2C%20tropical&flavor=oak');
  assert.deepEqual(parsed.filters.flavors, ['citrus, tropical', 'oak']);
});

test('repeated keys are read as a list and duplicates are dropped', () => {
  assert.deepEqual(parseShopState('?type=wine&type=wine').filters.categories, ['wine']);
  assert.deepEqual(parseShopState({ type: ['wine', 'spirit'] }).filters.categories, ['wine', 'spirit']);
  assert.deepEqual(parseShopState({ type: 'spirit' }).filters.categories, ['spirit']);
});

test('malformed values fall back to defaults instead of poisoning the view', () => {
  const parsed = parseShopState('?sort=hacked&q=%20%20&min=abc&max=-5&abv=abc&stock=0&unknown=1');
  assert.equal(parsed.sort, 'recommended');
  assert.equal(parsed.search, '');
  assert.equal(parsed.filters.minPrice, null);
  assert.equal(parsed.filters.maxPrice, null);
  assert.equal(parsed.filters.abv, null);
  assert.equal(parsed.filters.inStock, false);
  assert.equal(shopQuery(parsed), '');
  assert.equal(shopStateDefaults(parsed), true);
});

test('search is trimmed, capped and only emitted when present', () => {
  assert.equal(shopQuery({ ...defaultShopState(), search: '  merlot ' }), 'q=merlot');
  const long = 'x'.repeat(400);
  assert.equal(parseShopState(`?q=${long}`).search.length, 120);
});

test('a sort-only view is a shareable, non-default url', () => {
  const state = { ...defaultShopState(), sort: 'price-low' as const };
  assert.equal(shopQuery(state), 'sort=price-low');
  assert.equal(shopStateDefaults(state), false);
});

test('list length and value length are bounded so hand-edited urls cannot explode', () => {
  const many = Array.from({ length: 60 }, (_, i) => `type=v${i}`).join('&');
  assert.equal(parseShopState(many).filters.categories.length, 24);
  assert.equal(parseShopState(`?type=${'y'.repeat(200)}`).filters.categories[0].length, 80);
});
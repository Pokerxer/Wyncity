import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyFilters, filterShop, filterOptions, filterChips, pricePresets, contextualOptions } from '../src/lib/shop-filters';
import { demoOffers } from '../src/lib/demo';
const first = { ...demoOffers[0], id: 'first', beverageType: 'wine', origin: 'France', flavorNotes: ['berry'], abv: 12, variants: [{ ...demoOffers[0].variants[0], label: '75cl', sellingPrice: 8000, availableStock: 3 }] };
const second = { ...first, id: 'second', beverageType: 'spirit', origin: 'Japan', abv: 40, variants: [{ ...first.variants[0], label: '1L', sellingPrice: 250000 }] };
const unavailable = { ...first, id: 'missing', variants: [], sellingPrice: null, baseSellingPrice: null };
test('shop facets combine OR within a facet and AND across facets with exact price/ABV boundaries', () => {
  const filters = { ...emptyFilters(), categories: ['wine', 'spirit'], origins: ['France'], flavors: ['berry'], sizes: ['75cl'], minPrice: 8000, maxPrice: 8000, abv: { min: 12, max: 12 }, inStock: true };
  assert.deepEqual(filterShop([first, second, unavailable], filters).map(p => p.id), ['first']);
  assert.deepEqual(filterShop([first, second], { ...emptyFilters(), categories: ['wine', 'spirit'] }).map(p => p.id), ['first', 'second']);
  assert.equal(filterShop([unavailable], { ...emptyFilters(), minPrice: 0 }).length, 0);
});
test('real catalogue counts deduplicate options, upper price preset includes expensive bottles, chip removal preserves other facets', () => {
  const options = filterOptions([first, second]);
  assert.equal(options.maxPrice, 250000);
  assert.deepEqual(options.origins, [{ value: 'France', count: 1 }, { value: 'Japan', count: 1 }]);
  assert.equal(pricePresets(options.maxPrice).at(-1)?.max, 250000);
  const filters = { ...emptyFilters(), categories: ['wine'], origins: ['France'], inStock: true };
  const removed = filterChips(filters).find(chip => chip.key === 'categories:wine')!.remove();
  assert.deepEqual(removed.categories, []); assert.deepEqual(removed.origins, ['France']); assert.equal(removed.inStock, true);
  assert.equal(filterShop([first, second], emptyFilters()).length, 2);
});

test('size, price and availability must match the same variant', () => {
  const offer = { ...first, variants: [
    { ...first.variants[0], label: '75cl', sellingPrice: 8000, availableStock: 0 },
    { ...first.variants[0], label: '1L', sellingPrice: 15000, availableStock: 3 },
  ] };
  assert.equal(filterShop([offer], { ...emptyFilters(), sizes: ['1L'], maxPrice: 10000 }).length, 0);
  assert.equal(filterShop([offer], { ...emptyFilters(), sizes: ['75cl'], inStock: true }).length, 0);
  assert.equal(filterShop([offer], { ...emptyFilters(), sizes: ['1L'], minPrice: 12000, inStock: true }).length, 1);
  assert.equal(filterOptions([offer]).maxPrice, 15000);
});
test('unavailable bottles with a published catalogue price match price filters without inventing a size', () => {
  const offer = { ...unavailable, sellingPrice: 115300, availability: false };
  const priceFilter = { ...emptyFilters(), minPrice: 115300, maxPrice: 115300 };
  assert.equal(filterShop([offer], priceFilter).length, 1);
  assert.equal(filterShop([offer], { ...priceFilter, inStock: true }).length, 0);
  assert.equal(filterShop([offer], { ...priceFilter, sizes: ['75cl'] }).length, 0);
  assert.equal(filterOptions([offer]).maxPrice, 115300);
});
test('facet counts respect other selections and search without hiding removable zero-count values', () => {
  const options = contextualOptions([first, second], { ...emptyFilters(), origins: ['France'] }, '');
  assert.equal(options.categories.find(option => option.value === 'wine')?.count, 1);
  assert.equal(options.categories.find(option => option.value === 'spirit')?.count, 0);
  assert.equal(options.origins.find(option => option.value === 'Japan')?.count, 1);
  const searched = contextualOptions([first, second], emptyFilters(), 'Japan');
  assert.equal(searched.categories.find(option => option.value === 'wine')?.count, 0);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { availableOffer, defaultVariant, filterOffers, purchaseOption, relatedOffers, startingPrice } from '../src/lib/catalogue';
import { loadCataloguePages } from '../src/lib/catalogue-api';
import { demoOffers } from '../src/lib/demo';
const wine = { ...demoOffers[0], name: 'Château Rosé', origin: 'France', shortDescription: 'Dry berry wine', flavorNotes: ['stone_fruit'], variants: [
  { ...demoOffers[0].variants[0], id: 'empty', availableStock: 0 },
  { ...demoOffers[0].variants[0], id: 'ready', sellingPrice: 8000, availableStock: 8, maxOrderQuantity: 2 },
] };

test('selection skips sold-out variants and respects order limits without inventing a purchasable size', () => {
  assert.equal(defaultVariant(wine)?.id, 'ready');
  assert.equal(purchaseOption(wine, defaultVariant(wine)).maximum, 2);
  assert.equal(purchaseOption(wine, defaultVariant(wine)).stock, 8);
  assert.equal(availableOffer({ ...wine, variants: [] }), false);
  assert.equal(availableOffer({ ...wine, availability: false }), false);
  assert.equal(purchaseOption({ ...wine, requiresVariant: false, baseSellingPrice: null, sellingPrice: 9000 }).price, 9000);
  assert.equal(availableOffer({ ...wine, variants: wine.variants.map(v => ({ ...v, sellingPrice: 0 })) }), false);
});

test('search normalizes accents, matches multiple words and metadata, and price sorting leaves unknown prices last', () => {
  const unavailable = { ...wine, id: 'none', name: 'Unknown', variants: [], baseSellingPrice: null, sellingPrice: null };
  const query = { search: '  chateau FRANCE ', category: 'all', inStock: false, sort: 'recommended' as const };
  assert.equal(filterOffers([wine], query).length, 1);
  assert.equal(filterOffers([wine], { ...query, search: 'berry dry' }).length, 1);
  assert.equal(filterOffers([wine], { ...query, search: 'stone fruit' }).length, 1);
  assert.equal(filterOffers([wine], { ...query, category: 'juice' }).length, 0);
  assert.deepEqual(filterOffers([unavailable, wine], { ...query, search: '', inStock: true }).map(p => p.id), [wine.id]);
  assert.deepEqual(filterOffers([unavailable, wine], { ...query, search: '', sort: 'price-high' }).map(p => p.name), [wine.name, 'Unknown']);
});

test('display prices use real API prices without enabling unavailable sizes', () => {
  const unavailable = { ...wine, availability: false, variants: [], baseSellingPrice: null, sellingPrice: 115300 };
  assert.equal(startingPrice(unavailable), 115300);
  assert.equal(availableOffer(unavailable), false);
  assert.equal(purchaseOption(unavailable).price, null);
  assert.equal(startingPrice({ ...unavailable, sellingPrice: null }), null);
  assert.equal(startingPrice({ ...unavailable, sellingPrice: 0 }), null);
  assert.equal(startingPrice({ ...unavailable, baseSellingPrice: 0 }), 115300);
  assert.equal(startingPrice({ ...wine, sellingPrice: 100 }), 8000);
  assert.equal(startingPrice({ ...wine, availability: false }), Math.min(...wine.variants.map(v => v.sellingPrice)));
});

test('related products can fill a two-page carousel without exceeding the requested count', () => {
  const current = { ...demoOffers[0], id: 'current', beverageType: 'wine', origin: 'France' };
  const catalogue = Array.from({ length: 20 }, (_, index) => ({ ...current, id: `w-${index}`, name: `Wine ${index}` }));
  assert.equal(relatedOffers(current, catalogue, 8).length, 8);
  assert.deepEqual(relatedOffers(current, catalogue, 8).map(offer => offer.id), catalogue.slice(0, 8).map(offer => offer.id));
});

test('related products rank same type and origin above flavour overlap and never repeat the current bottle', () => {
  const current = { ...demoOffers[0], id: 'current', origin: 'France', beverageType: 'wine', abv: 13, flavorNotes: ['red_fruit'] };
  const catalogue = [
    { ...current, name: 'The bottle itself' },
    { ...current, id: 'same-type-other-origin', name: 'Rioja', origin: 'Spain', flavorNotes: [] },
    { ...current, id: 'other-type-same-origin', name: 'Cognac', beverageType: 'spirit', flavorNotes: [] },
    { ...current, id: 'unrelated', name: 'Ceres Guava', beverageType: 'juice', origin: 'South Africa', abv: 0, flavorNotes: [] },
  ];
  const ranked = relatedOffers(current, catalogue).map(offer => offer.id);
  // The current bottle is never suggested back to the customer, even if the
  // catalogue hands it to us alongside the others.
  assert.equal(ranked.includes(current.id), false);
  assert.deepEqual(ranked, ['same-type-other-origin', 'other-type-same-origin']);
  // Type dominates origin, so an exact type match from another country still wins.
  assert.equal(relatedOffers(current, catalogue)[0].origin !== current.origin, true);
});

test('related products drop bottles with no shared attributes and honour the limit', () => {
  const current = { ...demoOffers[0], id: 'current', beverageType: 'spirit', origin: 'Scotland', flavorNotes: [] };
  const catalogue = [
    { ...current, id: 'a', origin: 'Scotland' },
    { ...current, id: 'b', origin: 'Japan' },
    { ...current, id: 'c', origin: 'Ireland' },
    { ...demoOffers[3], id: 'd', beverageType: 'juice', origin: 'South Africa' },
  ];
  assert.deepEqual(relatedOffers(current, catalogue).map(offer => offer.id), ['a', 'b', 'c']);
  assert.equal(relatedOffers(current, catalogue, 2).length, 2);
  assert.deepEqual(relatedOffers(current, [catalogue[3]]), []);
});

test('related products prefer a purchasable bottle when similarity ties', () => {
  const current = { ...demoOffers[0], id: 'current', beverageType: 'wine', origin: 'France' };
  const soldOut = { ...current, id: 'sold-out', variants: [{ ...current.variants[0], availableStock: 0 }] };
  const inStock = { ...current, id: 'in-stock' };
  const catalogue = [soldOut, inStock];
  assert.deepEqual(relatedOffers(current, catalogue).map(offer => offer.id), ['in-stock', 'sold-out']);
  // Reversing the input must not change the tie-break outcome.
  assert.deepEqual(relatedOffers(current, catalogue.slice().reverse()).map(offer => offer.id), ['in-stock', 'sold-out']);
});

test('related products rank nearer strength higher within the same drink type', () => {
  const current = { ...demoOffers[0], id: 'current', beverageType: 'spirit', origin: '', abv: 40, flavorNotes: [] };
  const catalogue = [
    { ...current, id: 'far', abv: 4 },
    { ...current, id: 'near', abv: 43 },
  ];
  assert.deepEqual(relatedOffers(current, catalogue).map(offer => offer.id), ['near', 'far']);
});

test('catalogue pagination reads every API page, strips unused fields and fails if a page is missing', async () => {
  const page = (number: number) => ({ data: [{ ...demoOffers[0], id: String(number), description: 'Do not serialize the long description' }], pagination: { page: number, totalPages: 3, total: 3, limit: 1 } });
  const offers = await loadCataloguePages(async number => page(number));
  assert.deepEqual(offers.map(offer => offer.id), ['1', '2', '3']);
  assert.equal('description' in offers[0], false);
  await assert.rejects(loadCataloguePages(async number => number === 2 ? Promise.reject(new Error('API unavailable')) : page(number)));
  await assert.rejects(loadCataloguePages(async number => ({ ...page(number), data: [] })));
});

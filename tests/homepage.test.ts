import { test } from 'node:test';
import assert from 'node:assert/strict';
import { homeSelection, homeCategories } from '../src/lib/homepage';
import { demoOffers } from '../src/lib/demo';

test('home selection prioritizes distinct drink types and never includes unavailable offers or duplicates', () => {
  const first = demoOffers[0];
  const offers = [{ ...first, id: 'sold', availability: false }, first, { ...first, id: 'second' }, demoOffers[1], demoOffers[2], demoOffers[3]];
  const selected = homeSelection(offers, 4, false);
  assert.equal(selected.length, 4);
  assert.equal(selected.some(offer => offer.id === 'sold'), false);
  assert.equal(new Set(selected.map(offer => offer.id)).size, 4);
  assert.equal(new Set(selected.map(offer => offer.beverageType)).size, 4);
  assert.deepEqual(homeSelection(offers, 0), []);
});
test('live homepage selection excludes missing and invalid images before filling the available product slots', () => {
  const first = demoOffers[0];
  const withImage = { ...first, id: 'image', images: [{ url: 'https://example.com/bottle.jpg', alt: 'Bottle' }] };
  const invalid = { ...first, id: 'invalid', images: [{ url: 'javascript:alert(1)', alt: '' }] };
  assert.deepEqual(homeSelection([first, invalid, withImage]).map(offer => offer.id), ['image']);
  assert.deepEqual(homeSelection([first]), []);
});
test('homepage categories count real catalogue records and link only existing types', () => {
  const categories = homeCategories([demoOffers[0], { ...demoOffers[0], id: 'second' }, demoOffers[1]]);
  assert.equal(categories[0].type, demoOffers[0].beverageType);
  assert.equal(categories[0].count, 2);
  assert.equal(categories.length, 2);
  assert.deepEqual(homeCategories([]), []);
});
test('category artwork comes from its own drink type, prefers available products and keeps safe fallback images', () => {
  const first = demoOffers[0];
  const images = [{ url: 'https://example.com/wine.jpg', alt: 'Wine' }];
  const categories = homeCategories([
    { ...first, id: 'sold', availability: false, images: [{ url: 'https://example.com/sold.jpg', alt: '' }] },
    { ...first, images: [...images, ...images, { url: 'javascript:alert(1)', alt: '' }] },
    { ...demoOffers[2], images: [{ url: 'https://example.com/spirit.jpg', alt: 'Spirit' }] },
  ]);
  assert.deepEqual(categories[0].images.map(image => image.url), ['https://example.com/wine.jpg', 'https://example.com/sold.jpg']);
  assert.equal(categories[0].count, 2);
  assert.equal(categories[1].images[0].url, 'https://example.com/spirit.jpg');
});
test('category slider can include all catalogue drink types instead of stopping at six tiles', () => {
  const offers = Array.from({ length: 9 }, (_, index) => ({ ...demoOffers[0], id: `type-${index}`, beverageType: `type_${index}` }));
  assert.equal(homeCategories(offers).length, 9);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeBannerLink, selectHeroBanners, selectShopBanners } from '../src/lib/banners';
const hero = { id: 'hero', title: 'Featured', placement: 'home_hero', image: { url: 'https://images.example/banner.jpg' } };

test('hero selection ignores other placements and disabled devices, and respects display order', () => {
  const selected = selectHeroBanners([
    { ...hero, id: 'footer', placement: 'footer' },
    { ...hero, id: 'disabled', deviceTargeting: { desktop: false, mobile: false, tablet: false } },
    { ...hero, id: 'later', displayOrder: 2 },
    { ...hero, id: 'first', displayOrder: 1 },
  ]);
  assert.deepEqual(selected.map((banner) => banner.id), ['first', 'later']);
  assert.deepEqual(selectHeroBanners([]), []);
});

test('banner content rejects unsafe image URLs and unsafe CTA destinations', () => {
  for (const url of ['javascript:alert(1)', 'data:image/svg+xml,test', 'https://user:secret@images.example/image']) {
    assert.throws(() => selectHeroBanners([{ ...hero, image: { url } }]));
  }
  for (const url of ['javascript:alert(1)', '//foreign.example', '/\\foreign.example', 'https://user:secret@foreign.example']) {
    assert.equal(safeBannerLink(url), null);
  }
  assert.equal(safeBannerLink('/#collection'), '/#collection');
  assert.equal(safeBannerLink('https://example.com/collection'), 'https://example.com/collection');
});

test('shop banners only use exact shop placement, ordered and device-enabled', () => {
  const shop = { ...hero, placement: 'shop' };
  const selected = selectShopBanners([
    hero,
    { ...shop, id: 'old-placement', placement: 'shop_hero' },
    { ...shop, id: 'later', displayOrder: 2 },
    { ...shop, id: 'first', displayOrder: 1 },
    { ...shop, id: 'disabled', deviceTargeting: { desktop: false, mobile: false, tablet: false } },
  ]);
  assert.deepEqual(selected.map(b => b.id), ['first', 'later']);
  assert.deepEqual(selectShopBanners([hero]), []);
});

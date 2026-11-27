import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hasRemoteMatch } from 'next/dist/shared/lib/match-remote-pattern';
import config from '../next.config';

test('live Cloudinary product images are allowed while unrelated sources stay blocked', () => {
  const allowed = (src: string) => hasRemoteMatch([], config.images?.remotePatterns || [], new URL(src));
  assert.equal(allowed('https://res.cloudinary.com/ds1sacenk/image/upload/v1788353363/drinksharbour/products/gallery/wrafhwxj2ewazalckzfb.jpg'), true);
  assert.equal(allowed('https://res.cloudinary.com/dpydlvp2h/image/upload/v1791201018/drinksharbour/banners/j20f6nvw9tvitvd6q7aq.png'), true);
  assert.equal(allowed('https://res.cloudinary.com/another-account/image/upload/product.jpg'), false);
  assert.equal(allowed('http://res.cloudinary.com/ds1sacenk/image/upload/product.jpg'), false);
  assert.equal(allowed('https://example.com/product.jpg'), false);
});

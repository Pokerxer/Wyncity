import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addToCart, updateQuantity, cartPayload } from '../src/lib/cart';
const row = {
  subProductId: 'a'.repeat(24),
  sizeId: 'b'.repeat(24),
  name: 'Wine',
  label: '75cl',
  price: 5000,
  quantity: 1,
  maximum: 3,
  alcoholic: true,
};
test('cart merges the same size, keeps sizes separate and caps stock', () => {
  let cart = addToCart([], row);
  cart = addToCart(cart, { ...row, quantity: 9 });
  assert.equal(cart[0].quantity, 3);
  cart = addToCart(cart, { ...row, sizeId: 'c'.repeat(24) });
  assert.equal(cart.length, 2);
  assert.equal(updateQuantity(cart, 0, 0).length, 1);
});
test('checkout request excludes browser prices, labels and quantities outside stock', () => {
  assert.deepEqual(cartPayload([row]), [
    { subProductId: row.subProductId, sizeId: row.sizeId, quantity: 1 },
  ]);
  assert.equal(updateQuantity([row], 0, 100)[0].quantity, 3);
});

test('saved cart validates fields, merges duplicates and clamps quantities', async () => {
  const { restoreCart } = await import('../src/lib/cart');
  assert.deepEqual(restoreCart(null), []);
  assert.deepEqual(restoreCart([null, { ...row, alcoholic: 'yes' }, { ...row, label: null }, { ...row, maximum: Infinity }]), []);
  const restored = restoreCart([{ ...row, quantity: 20 }, row]);
  assert.equal(restored.length, 1);
  assert.equal(restored[0].quantity, 3);
  assert.deepEqual(addToCart([row], { ...row, quantity: NaN }), [row]);
  assert.deepEqual(updateQuantity([row], 0, -Infinity), [row]);
});

test('cart image metadata persists safely and never enters checkout payloads', async () => {
  const { restoreCart } = await import('../src/lib/cart');
  const imageUrl = 'https://res.cloudinary.com/ds1sacenk/image/upload/product.jpg';
  const cart = restoreCart([{ ...row, imageUrl }]);
  assert.equal(cart[0].imageUrl, imageUrl);
  assert.equal('imageUrl' in cartPayload(cart)[0], false);
  assert.equal(restoreCart([{ ...row, imageUrl: 'javascript:alert(1)' }])[0].imageUrl, undefined);
});

test('cart reconciliation uses current per-size stock, prices and images instead of saved limits', async () => {
  const { reconcileCart } = await import('../src/lib/cart');
  const snapshot = { [row.subProductId]: { imageUrl: 'https://example.com/bottle.jpg', options: [{ sizeId: row.sizeId, label: '75cl', price: 6000, maximum: 2 }] } };
  const next = reconcileCart([{ ...row, quantity: 99, maximum: 100 }], snapshot);
  assert.equal(next[0].quantity, 2);
  assert.equal(next[0].maximum, 2);
  assert.equal(next[0].price, 6000);
  assert.equal(next[0].imageUrl, snapshot[row.subProductId].imageUrl);
  assert.equal(addToCart(next, { ...next[0], quantity: 5 })[0].quantity, 2);
  assert.equal(updateQuantity(next, 0, 99)[0].quantity, 2);
  assert.deepEqual(reconcileCart(next, { [row.subProductId]: { options: [{ sizeId: row.sizeId, label: '75cl', price: 6000, maximum: 0 }] } }), []);
});

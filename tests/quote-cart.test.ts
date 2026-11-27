import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quoteMatchesCart } from '../src/lib/quote-cart';
const a = { subProductId: 'a'.repeat(24), sizeId: 'c'.repeat(24), quantity: 1 };
const b = { subProductId: 'b'.repeat(24), sizeId: 'd'.repeat(24), quantity: 2 };
test('server-sorted quote matches cart regardless of insertion order', () => {
  assert.equal(quoteMatchesCart([a, b], [b, a]), true);
});
test('normalized IDs and combined duplicate requested quantities match one server line', () => {
  assert.equal(
    quoteMatchesCart(
      [{ ...a, quantity: 3 }],
      [{ ...a, subProductId: a.subProductId.toUpperCase(), quantity: 2 }, a],
    ),
    true,
  );
});
test('wrong products, variants, quantities, missing lines and duplicate returned lines are refused', () => {
  for (const returned of [
    [a],
    [a, { ...b, subProductId: 'e'.repeat(24) }],
    [a, { ...b, sizeId: a.sizeId }],
    [a, { ...b, quantity: 3 }],
    [a, a],
    [a, b, { ...a, subProductId: 'e'.repeat(24) }],
  ])
    assert.equal(quoteMatchesCart(returned, [a, b]), false);
});
test('base product and size variant remain separate identities', () => {
  assert.equal(
    quoteMatchesCart(
      [{ ...a, sizeId: null }, a],
      [a, { ...a, sizeId: undefined }],
    ),
    true,
  );
  assert.equal(quoteMatchesCart([{ ...a, sizeId: null }], [a]), false);
});

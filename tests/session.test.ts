import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signCheckout, readCheckout } from '../src/lib/checkout-session';
const secret = 'x'.repeat(32),
  id = 'a'.repeat(64);
test('checkout cookie binds a handle and rejects alteration and expiration', () => {
  const value = signCheckout(id, secret, 100);
  assert.equal(readCheckout(value, secret, 101), id);
  assert.equal(readCheckout(value + 'x', secret, 101), null);
  assert.equal(readCheckout(value, 'y'.repeat(32), 101), null);
  assert.equal(readCheckout(value, secret, 100 + 86400 * 7 + 1), null);
});

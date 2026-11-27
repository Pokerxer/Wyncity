import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orderInput, sameOrigin } from '../src/lib/request';
const input = {
  items: [{ subProductId: 'a'.repeat(24), quantity: 1 }],
  shippingMethod: 'pickup',
  ageVerified: true,
};
test('website input rejects price tampering and unknown tenant selectors', () => {
  assert.equal(orderInput.safeParse(input).success, true);
  assert.equal(orderInput.safeParse({ ...input, total: 1 }).success, false);
  assert.equal(
    orderInput.safeParse({ ...input, tenantId: 'foreign' }).success,
    false,
  );
  assert.equal(
    orderInput.safeParse({ ...input, items: [{ ...input.items[0], price: 1 }] })
      .success,
    false,
  );
});
test('mutations only accept the configured website origin', () => {
  assert.equal(
    sameOrigin(
      new Request('http://localhost', {
        headers: { origin: 'https://evil.test' },
      }),
      'https://wyn.example',
    ),
    false,
  );
  assert.equal(
    sameOrigin(
      new Request('http://localhost', {
        headers: { origin: 'https://wyn.example' },
      }),
      'https://wyn.example',
    ),
    true,
  );
});

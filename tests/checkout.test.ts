import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orderInput } from '../src/lib/request';
import { removePurchased } from '../src/lib/checkout-cart';
import { readAttempt, paymentUrl } from '../src/lib/checkout-attempt';
import { quoteSchema } from '../src/lib/checkout-contract';
const item = { subProductId: 'a'.repeat(24), quantity: 1 };
test('delivery and contact details reject blank fields and non-phone strings', () => {
  const base = { items: [item], ageVerified: true, shippingMethod: 'standard' };
  assert.equal(orderInput.safeParse(base).success, false);
  assert.equal(
    orderInput.safeParse({
      ...base,
      shipping: {
        address: '   ',
        city: 'Abuja',
        state: 'FCT',
        country: 'Nigeria',
      },
    }).success,
    false,
  );
  const customer = {
    firstName: '  Ada ',
    lastName: ' Obi ',
    email: 'ada@example.com',
    phone: '08012345678',
  };
  const pickup = { ...base, shippingMethod: 'pickup', customer };
  assert.equal(orderInput.parse(pickup).customer?.firstName, 'Ada');
  assert.equal(
    orderInput.safeParse({
      ...pickup,
      customer: { ...customer, phone: 'letters only' },
    }).success,
    false,
  );
});
test('paid checkout subtracts only purchased quantities and preserves later cart additions', () => {
  const line = {
    ...item,
    name: 'Wine',
    label: '75cl',
    price: 100,
    quantity: 4,
    maximum: 8,
    alcoholic: true,
  };
  const other = { ...line, subProductId: 'b'.repeat(24), quantity: 1 };
  assert.deepEqual(removePurchased([line, other], [{ ...item, quantity: 2 }]), [
    { ...line, quantity: 2 },
    other,
  ]);
  assert.deepEqual(removePurchased([line], [{ ...item, quantity: 5 }]), []);
  assert.deepEqual(
    removePurchased([line], [{ ...item, sizeId: 'c'.repeat(24), quantity: 2 }]),
    [line],
  );
});
test('corrupt attempts are ignored and payment URLs only accept hosted Paystack', () => {
  assert.equal(readAttempt('{broken'), null);
  assert.equal(
    readAttempt(
      JSON.stringify({ id: 'bad', fingerprint: 'private contact data' }),
    ),
    null,
  );
  assert.equal(
    paymentUrl('https://checkout.paystack.com/valid'),
    'https://checkout.paystack.com/valid',
  );
  for (const value of [
    'https://evil.test',
    'https://evil@checkout.paystack.com/path',
    'http://checkout.paystack.com/path',
    'https://checkout.paystack.com:8443/path',
  ])
    assert.equal(paymentUrl(value), null);
});
test('quotes refuse malformed or inconsistent money and currency', () => {
  const quote = {
    currency: 'NGN',
    subtotal: 100,
    shippingFee: 20,
    total: 120,
    items: [
      { ...item, sizeId: null, name: 'Wine', unitPrice: 100, subtotal: 100 },
    ],
  };
  assert.equal(quoteSchema.safeParse(quote).success, true);
  assert.equal(quoteSchema.safeParse({ ...quote, total: 1 }).success, false);
  assert.equal(
    quoteSchema.safeParse({ ...quote, currency: 'USD' }).success,
    false,
  );
});

import { readCheckoutDetails, signCheckout } from '../src/lib/checkout-session';
test('the signed checkout session binds an attempt and malformed signatures fail closed', () => {
  const id = 'd'.repeat(64),
    attempt = 'b8e187f7-591c-4569-bdef-118ad04a6c8c';
  const cookie = signCheckout(id, 'secret', 100, attempt);
  assert.deepEqual(readCheckoutDetails(cookie, 'secret', 101), { id, attempt });
  assert.equal(
    readCheckoutDetails(
      cookie.split('.')[0] + '.' + 'é'.repeat(43),
      'secret',
      101,
    ),
    null,
  );
});

import {
  checkoutBinding,
  checkoutBelongsTo,
} from '../src/lib/checkout-session';
test('checkout cookie binding isolates customer, tenant and issuing key without exposing them', () => {
  const binding = checkoutBinding('customer-a', 'tenant-a', 'private-key-a');
  const saved = readCheckoutDetails(
    signCheckout('d'.repeat(64), 'secret', 100, undefined, binding),
    'secret',
    101,
  )!;
  assert.equal(checkoutBelongsTo(saved, binding), true);
  for (const wrong of [
    checkoutBinding('customer-b', 'tenant-a', 'private-key-a'),
    checkoutBinding('customer-a', 'tenant-b', 'private-key-a'),
    checkoutBinding('customer-a', 'tenant-a', 'private-key-b'),
  ])
    assert.equal(checkoutBelongsTo(saved, wrong), false);
  assert.equal(binding.includes('private-key-a'), false);
  assert.equal(checkoutBelongsTo({}, binding), false);
});

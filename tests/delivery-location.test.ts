import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orderInput } from '../src/lib/request';
const delivery = {
  items: [{ subProductId: 'a'.repeat(24), quantity: 1 }],
  shippingMethod: 'standard',
  ageVerified: true,
  shipping: {
    address: '12 City Road',
    city: 'Abuja',
    state: 'FCT',
    country: 'Nigeria',
    lga: 'Municipal Area Council',
    postalCode: '900001',
    coordinates: { latitude: 9.0765, longitude: 7.3986 },
  },
};
test('delivery requests accept the selected location and LGA without browser pricing authority', () => {
  const result = orderInput.safeParse(delivery);
  assert.equal(result.success, true);
  if (result.success)
    assert.equal(result.data.shipping?.coordinates?.latitude, 9.0765);
  assert.equal(
    orderInput.safeParse({
      ...delivery,
      shipping: { ...delivery.shipping, price: 1 },
    }).success,
    false,
  );
});
test('delivery requests reject missing coordinate partners, non-finite and out-of-range coordinates', () => {
  for (const coordinates of [
    { latitude: 9 },
    { latitude: 91, longitude: 7 },
    { latitude: 9, longitude: Infinity },
    { latitude: 9, longitude: -181 },
  ])
    assert.equal(
      orderInput.safeParse({
        ...delivery,
        shipping: { ...delivery.shipping, coordinates },
      }).success,
      false,
    );
});

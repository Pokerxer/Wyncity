import { test } from 'node:test';
import assert from 'node:assert/strict';
import { whatsappNumber, whatsappOrderLink } from '../src/lib/whatsapp';
import { demoOffers } from '../src/lib/demo';

const offer = { ...demoOffers[0], variants: [
  { ...demoOffers[0].variants[0], id: 'size', label: '75cl', sellingPrice: 8000, availableStock: 3, maxOrderQuantity: 2 },
] };
const contact = { phone: '+234 (800) 000-0000', siteUrl: 'https://shop.example/path?private=ignored' };
test('WhatsApp links encode the selected real size, bounded quantity and canonical product URL', () => {
  const link = new URL(whatsappOrderLink({ ...contact, offer, variant: offer.variants[0], quantity: 10 })!);
  assert.equal(link.origin, 'https://wa.me');
  assert.equal(link.pathname, '/2348000000000');
  const message = link.searchParams.get('text')!;
  assert.match(message, /Size: 75cl\nQuantity: 2/);
  assert.match(message, /Listed unit price: ₦8,000.00/);
  assert.match(message, /Estimated total: ₦16,000.00/);
  assert.ok(message.includes(`https://shop.example/product/${offer.id}`));
  assert.equal(message.includes('private=ignored'), false);
  assert.match(message, /confirm the final price and delivery/);
});
test('unavailable size enquiries never invent a price or imply stock confirmation', () => {
  const link = new URL(whatsappOrderLink({ ...contact, offer: { ...offer, variants: [], availability: false }, quantity: 1 })!);
  const message = link.searchParams.get('text')!;
  assert.match(message, /Please confirm available sizes/);
  assert.match(message, /Please confirm availability/);
  assert.equal(message.includes('Listed unit price'), false);
});
test('missing or invalid contact configuration never creates a misleading chat link', () => {
  assert.equal(whatsappNumber(undefined), null);
  assert.equal(whatsappNumber('08000000000'), null);
  assert.equal(whatsappNumber('234abc0000000'), null);
  assert.equal(whatsappOrderLink({ ...contact, phone: '', offer, quantity: 1 }), null);
  assert.equal(whatsappOrderLink({ ...contact, siteUrl: 'javascript:alert(1)', offer, quantity: 1 }), null);
  assert.equal(whatsappOrderLink({ ...contact, siteUrl: 'https://user:secret@example.com', offer, quantity: 1 }), null);
});

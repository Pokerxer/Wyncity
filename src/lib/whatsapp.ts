import type { Offer, Variant } from './types';
import { naira } from './types';
import { purchaseOption } from './catalogue';

export function whatsappNumber(value: string | undefined): string | null {
  const number = value?.trim().replace(/[+\s()-]/g, '') ?? '';
  return /^[1-9]\d{7,14}$/.test(number) ? number : null;
}

export function whatsappOrderLink({ phone, siteUrl, offer, variant, quantity }: {
  phone: string; siteUrl: string; offer: Offer; variant?: Variant; quantity: number;
}): string | null {
  const number = whatsappNumber(phone);
  if (!number) return null;
  let productUrl: URL;
  try {
    productUrl = new URL(`/product/${encodeURIComponent(offer.id)}`, siteUrl);
    if (!['http:', 'https:'].includes(productUrl.protocol) || productUrl.username || productUrl.password) return null;
  } catch { return null; }
  const selected = offer.requiresVariant ? offer.variants.find(size => size.id === variant?.id) : undefined;
  const option = purchaseOption(offer, selected);
  const amount = Number.isFinite(quantity) ? Math.max(1, Math.min(Math.floor(quantity), Math.max(1, option.maximum))) : 1;
  const lines = [
    'Hello Wyn City, I would like to order:',
    `Product: ${offer.name}`,
    `Size: ${selected?.label ?? (offer.requiresVariant ? 'Please confirm available sizes' : 'Single unit')}`,
    `Quantity: ${amount}`,
    ...(option.price != null && option.price > 0 ? [`Listed unit price: ${naira(option.price, 2)}`, `Estimated total: ${naira(option.price * amount, 2)}`] : []),
    ...(!option.available ? ['Please confirm availability.'] : []),
    `Product link: ${productUrl.href}`,
    'Please confirm the final price and delivery details.',
  ];
  return `https://wa.me/${number}?text=${encodeURIComponent(lines.join('\n'))}`;
}

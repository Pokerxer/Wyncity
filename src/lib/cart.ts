import type { CartLine } from './types';

export function safeCartImage(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : undefined;
  } catch { return undefined; }
}

function validLine(value: unknown): value is CartLine {
  if (!value || typeof value !== 'object') return false;
  const row = value as CartLine;
  return typeof row.subProductId === 'string' && row.subProductId.length > 0 &&
    (row.sizeId === undefined || typeof row.sizeId === 'string') &&
    typeof row.name === 'string' && typeof row.label === 'string' &&
    typeof row.alcoholic === 'boolean' && Number.isFinite(row.price) && row.price > 0 &&
    Number.isSafeInteger(row.quantity) && row.quantity > 0 &&
    Number.isSafeInteger(row.maximum) && row.maximum > 0;
}

export function restoreCart(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 50).reduce<CartLine[]>((cart, row) =>
    validLine(row) ? addToCart(cart, row) : cart, []);
}

export function addToCart(cart: CartLine[], line: CartLine): CartLine[] {
  if (!validLine(line)) return cart;
  line = { ...line, imageUrl: safeCartImage(line.imageUrl) };
  const index = cart.findIndex(row => row.subProductId === line.subProductId && row.sizeId === line.sizeId);
  if (index < 0) {
    if (cart.length >= 50) return cart;
    return [...cart, { ...line, quantity: Math.min(line.maximum, line.quantity) }];
  }
  return cart.map((row, i) => i === index
    ? { ...line, quantity: Math.min(line.maximum, row.quantity + line.quantity) }
    : row);
}
export function updateQuantity(cart: CartLine[], index: number, quantity: number): CartLine[] {
  if (!Number.isFinite(quantity)) return cart;
  if (quantity <= 0) return cart.filter((_, i) => i !== index);
  return cart.map((row, i) => i === index
    ? { ...row, quantity: Math.min(row.maximum, Math.max(1, Math.floor(quantity))) }
    : row);
}
export const cartPayload = (cart: CartLine[]) =>
  cart.map(({ subProductId, sizeId, quantity }) => ({
    subProductId, ...(sizeId ? { sizeId } : {}), quantity,
  }));

export type CartSnapshot = Record<string, { imageUrl?: string; options: { sizeId?: string; label: string; price: number | null; maximum: number }[] }>;
export function reconcileCart(cart: CartLine[], snapshot: CartSnapshot): CartLine[] {
  return cart.flatMap(line => {
    const product = snapshot[line.subProductId];
    const option = product?.options.find(size => size.sizeId === line.sizeId);
    if (!option || option.maximum < 1 || option.price == null || option.price <= 0) return [];
    return [{ ...line, imageUrl: safeCartImage(product.imageUrl), label: option.label,
      price: option.price, maximum: option.maximum, quantity: Math.min(line.quantity, option.maximum) }];
  });
}

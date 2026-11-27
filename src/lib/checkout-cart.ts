import type { CartLine } from './types';
export type PurchasedLine = {
  subProductId: string;
  sizeId?: string;
  quantity: number;
};
/** Subtract this order only; bottles added during payment remain in the basket. */
export function removePurchased(
  cart: CartLine[],
  purchased: PurchasedLine[],
): CartLine[] {
  return cart.flatMap((line) => {
    const quantity = purchased
      .filter(
        (item) =>
          item.subProductId === line.subProductId &&
          item.sizeId === line.sizeId,
      )
      .reduce((sum, item) => sum + item.quantity, 0);
    const remaining = line.quantity - quantity;
    return remaining > 0 ? [{ ...line, quantity: remaining }] : [];
  });
}

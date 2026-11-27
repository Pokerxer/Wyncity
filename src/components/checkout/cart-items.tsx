'use client';
import type { CartLine, Quote } from '@/lib/types';
import { naira } from '@/lib/types';
export default function CartItems({
  cart,
  quote,
  busy,
  canIncrease,
  update,
}: {
  cart: CartLine[];
  quote: Quote | null;
  busy: boolean;
  canIncrease: boolean;
  update: (index: number, quantity: number) => void;
}) {
  return (
    <div className="checkout-bottles ui-checkout-bottles">
      <h2>
        <span>01</span> Your bottles
      </h2>
      {cart.map((line, index) => {
        const quoted = quote?.items.find(
          (item) =>
            item.subProductId === line.subProductId &&
            (item.sizeId || undefined) === line.sizeId,
        );
        const price = quoted?.unitPrice ?? line.price;
        return (
          <div
            key={`${line.subProductId}:${line.sizeId}`}
            className="cart-line ui-cart-line"
          >
            <div className="checkout-thumbnail">
              {line.imageUrl ? (
                <img src={line.imageUrl} alt="" />
              ) : (
                <span aria-hidden="true">♧</span>
              )}
            </div>
            <div className="checkout-line-details">
              <h3>{line.name}</h3>
              <p>
                {line.label} · {naira(price, 2)} each
              </p>
              <button
                type="button"
                className="text-button ui-text-button"
                disabled={busy}
                aria-label={`Remove ${line.name}`}
                onClick={() => update(index, 0)}
              >
                Remove
              </button>
            </div>
            <div className="checkout-line-total">
              <strong>{naira(price * line.quantity, 2)}</strong>
              <div className="quantity ui-quantity">
                <button
                  type="button"
                  disabled={busy}
                  aria-label={`Decrease ${line.name}`}
                  onClick={() => update(index, line.quantity - 1)}
                >
                  −
                </button>
                <span aria-label={`Quantity for ${line.name}`}>
                  {line.quantity}
                </span>
                <button
                  type="button"
                  disabled={
                    busy || !canIncrease || line.quantity >= line.maximum
                  }
                  aria-label={`Increase ${line.name}`}
                  onClick={() => update(index, line.quantity + 1)}
                >
                  +
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

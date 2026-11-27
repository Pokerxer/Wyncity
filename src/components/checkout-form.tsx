'use client';
import Link from 'next/link';
import { useRef } from 'react';
import CustomerFields from './customer-fields';
import { useCart } from '@/store/hooks';
import CartSkeleton from './loading/cart-skeleton';
import { naira } from '@/lib/types';
import { useCheckout } from './checkout/use-checkout';
import CartItems from './checkout/cart-items';
import DeliveryFeeDetails from './checkout/delivery-fee-details';
export default function CheckoutForm({ demo }: { demo: boolean }) {
  const { cart, update, ready, canIncrease, stockNotice } = useCart();
  const form = useRef<HTMLFormElement>(null);
  const flow = useCheckout(cart, demo, form);
  const {
    method,
    setMethod,
    age,
    setAge,
    busy,
    quoting,
    quote,
    notice,
    invalidate,
    submit,
  } = flow;
  const estimated = cart.reduce(
    (total, line) => total + line.price * line.quantity,
    0,
  );
  const alcoholic = cart.some((line) => line.alcoholic);
  if (!ready) return <CartSkeleton />;
  if (!cart.length)
    return (
      <section className="empty ui-empty">
        <h1>Your cart is waiting for a good bottle.</h1>
        <Link className="button ui-button" href="/shop">
          Explore the collection
        </Link>
        <p>
          <Link className="text-button ui-text-button" href="/checkout/return">
            Check an existing checkout
          </Link>
        </p>
      </section>
    );
  return (
    <section className="checkout-page ui-checkout-page">
      <Link className="text-button ui-text-button" href="/shop">
        ← Continue shopping
      </Link>
      <p className="eyebrow ui-eyebrow">YOUR NEXT GOOD MOMENT</p>
      <h1>Your cart</h1>
      <p className="checkout-intro">
        A few details, then you’re ready for a good moment.
      </p>
      <ol className="checkout-steps">
        <li aria-current="step">1 · Review & details</li>
        <li>2 · Secure payment</li>
        <li>3 · Confirmation</li>
      </ol>
      {demo && (
        <p className="demo-note ui-demo-note">
          Design preview · Checkout is disabled until the store is connected.
        </p>
      )}
      {stockNotice && <p role="status">{stockNotice}</p>}
      <form
        ref={form}
        onChange={invalidate}
        onSubmit={(event) => {
          event.preventDefault();
          void submit(event.currentTarget, 'checkout');
        }}
        className="checkout-grid ui-checkout-grid"
      >
        <div className="checkout-details ui-checkout-details">
          <CartItems
            cart={cart}
            quote={quote}
            busy={busy}
            canIncrease={canIncrease}
            update={update}
          />
          <CustomerFields
            busy={busy}
            method={method}
            setMethod={setMethod}
            onChange={invalidate}
          />
          {alcoholic && (
            <label className="age-confirm ui-age-confirm">
              <input
                type="checkbox"
                checked={age}
                disabled={busy}
                onChange={(event) => {
                  setAge(event.target.checked);
                  invalidate();
                }}
                required
              />
              I confirm I am 18 or over.
            </label>
          )}
        </div>
        <aside
          className="order-summary ui-order-summary"
          aria-label="Order summary"
        >
          <p className="eyebrow ui-eyebrow">YOUR ORDER</p>
          <h2>A good choice.</h2>
          <div>
            <span>
              {cart.reduce((sum, line) => sum + line.quantity, 0)} bottles ·
              Subtotal{quote ? '' : ' (estimate)'}
            </span>
            <strong>{naira(quote?.subtotal ?? estimated, 2)}</strong>
          </div>
          <div>
            <span>{method === 'pickup' ? 'Store pickup' : 'Delivery'}</span>
            <strong>
              {quote
                ? naira(quote.shippingFee, 2)
                : method === 'pickup'
                  ? naira(0)
                  : 'Calculate below'}
            </strong>
          </div>
          <DeliveryFeeDetails shipping={quote?.shipping} />
          <div className="total">
            <span>{quote ? 'Confirmed total' : 'Estimated total'}</span>
            <strong>{naira(quote?.total ?? estimated, 2)}</strong>
          </div>
          <p>
            {quote
              ? 'Prices and stock are checked again when payment starts.'
              : 'Update your total to confirm the store’s prices and delivery fee.'}
          </p>
          <button
            type="button"
            className="button ui-button secondary"
            disabled={busy || quoting || demo || !canIncrease}
            onClick={(event) => {
              if (event.currentTarget.form)
                void submit(event.currentTarget.form, 'quote');
            }}
          >
            Update total
          </button>
          <button
            className="button ui-button"
            type="submit"
            disabled={busy || quoting || demo || !canIncrease}
          >
            {busy || quoting ? 'Please wait…' : 'Continue to Paystack ↗'}
          </button>
          <p className="payment-security">Secure payment with Paystack · NGN</p>
          <p role="status" aria-live="polite" className="checkout-notice">
            {notice}
          </p>
          <Link href="/checkout/return" className="text-button ui-text-button">
            Check an existing checkout
          </Link>
        </aside>
      </form>
    </section>
  );
}

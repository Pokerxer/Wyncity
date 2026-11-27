'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/store/hooks';
import { naira, type Checkout } from '@/lib/types';
import { checkoutSchema } from '@/lib/checkout-contract';
import {
  attemptKey,
  checkoutLock,
  paymentUrl,
  readAttempt,
} from '@/lib/checkout-attempt';
export default function PaymentStatus({ demo }: { demo: boolean }) {
  const { completePurchase, ready } = useCart();
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(!demo),
    [missing, setMissing] = useState(false);
  const initialized = useRef(false),
    acting = useRef(false);
  async function finish(result: Checkout) {
    if (!['paid', 'cancelled'].includes(result.status)) return;
    await checkoutLock(async () => {
      const attempt = readAttempt(localStorage.getItem(attemptKey));
      if (
        !attempt ||
        (attempt.checkoutId !== result.id && attempt.id !== result.attempt)
      )
        return;
      if (result.status === 'paid') {
        const marker = 'wyn-city-paid-' + result.id;
        if (!localStorage.getItem(marker)) {
          localStorage.setItem(marker, '1');
          completePurchase(attempt.items);
        }
      }
      localStorage.removeItem(attemptKey);
      sessionStorage.removeItem('wyn-city-attempt');
    });
  }
  async function act(action?: 'verify' | 'cancel') {
    if (acting.current) return;
    acting.current = true;
    setBusy(true);
    setNotice('');
    try {
      const response = await fetch(
        '/api/checkout/status',
        action
          ? {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action }),
            }
          : {},
      );
      const result = await response.json();
      if (response.status === 404) {
        setMissing(true);
        setNotice(
          'There is no saved checkout in this browser. Return to your cart to start one.',
        );
        return;
      }
      if (!response.ok)
        throw new Error(result.message || 'Unable to check this payment.');
      const verified = checkoutSchema.parse(result);
      setCheckout(verified);
      setMissing(false);
      try {
        await finish(verified);
      } catch {
        setNotice(
          'Your order status is confirmed. Your cart was kept because browser storage is unavailable.',
        );
      }
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : 'Unable to check payment. Please try again.',
      );
    } finally {
      acting.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!initialized.current && !demo && ready) {
      initialized.current = true;
      void act('verify');
    }
  }, [demo, ready]);
  const paid = checkout?.status === 'paid',
    cancelled = checkout?.status === 'cancelled',
    review = checkout?.status === 'needs_review';
  const url = paymentUrl(checkout?.authorizationUrl);
  return (
    <section className="payment-page ui-payment-page">
      <div className="payment-status-icon" aria-hidden="true">
        {paid ? '✓' : cancelled ? '×' : '↗'}
      </div>
      <p className="eyebrow ui-eyebrow">WYN CITY CHECKOUT</p>
      <h1>
        {paid
          ? 'Here’s to a good choice.'
          : cancelled
            ? 'Your checkout is cancelled.'
            : review
              ? 'Your payment needs a review.'
              : missing
                ? 'No checkout to check yet.'
                : 'Let’s check your payment.'}
      </h1>
      <p>
        {paid
          ? 'Your payment has been verified. The store will prepare your order.'
          : cancelled
            ? 'Your reserved stock has been released. Your cart is ready whenever you are.'
            : review
              ? 'Please contact the store before placing another order. This payment needs to be reviewed.'
              : demo
                ? 'Payments are disabled in this design preview.'
                : 'We confirm payment directly with Paystack. Keep this page handy if you need to resume or check your payment.'}
      </p>
      {checkout && (
        <div className="payment-receipt">
          <p>
            Order{' '}
            <strong>{checkout.orderNumber || 'Awaiting confirmation'}</strong>
          </p>
          {checkout.total != null && (
            <p>
              Total <strong>{naira(checkout.total, 2)}</strong>
            </p>
          )}
          <p>
            Status{' '}
            <strong>
              {paid
                ? 'Payment confirmed'
                : cancelled
                  ? 'Cancelled'
                  : review
                    ? 'Review required'
                    : 'Payment pending'}
            </strong>
          </p>
        </div>
      )}
      <p role="status" aria-live="polite">
        {busy ? 'Checking with the store…' : notice}
      </p>
      {!demo && !paid && !cancelled && !review && !missing && (
        <div className="payment-actions ui-payment-actions">
          {url && (
            <a className="button ui-button" href={url}>
              Resume Paystack payment ↗
            </a>
          )}
          <button
            className="button ui-button secondary"
            disabled={busy || !ready}
            onClick={() => void act('verify')}
          >
            Check payment again
          </button>
          <button
            className="text-button ui-text-button"
            disabled={busy || !ready}
            onClick={() => void act('cancel')}
          >
            Cancel abandoned checkout
          </button>
        </div>
      )}
      <Link
        href={cancelled || missing ? '/checkout' : '/shop'}
        className="text-button ui-text-button"
      >
        {cancelled || missing
          ? 'Return to your cart'
          : 'Back to the collection'}{' '}
        ↗
      </Link>
    </section>
  );
}

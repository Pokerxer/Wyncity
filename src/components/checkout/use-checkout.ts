'use client';
import { ZodError } from 'zod';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { useAutomaticQuote } from './use-automatic-quote';
import { deliveryPayload } from '@/lib/delivery-payload';
import { cartPayload } from '@/lib/cart';
import { orderInput } from '@/lib/request';
import { checkoutSchema, quoteSchema } from '@/lib/checkout-contract';
import {
  attemptKey,
  checkoutLock,
  fingerprint,
  paymentUrl,
  readAttempt,
} from '@/lib/checkout-attempt';
import type { CartLine, Quote } from '@/lib/types';
export function useCheckout(
  cart: CartLine[],
  demo: boolean,
  form: RefObject<HTMLFormElement | null>,
) {
  const [method, setMethod] = useState('pickup');
  const [age, setAge] = useState(false);
  const [busy, setBusy] = useState(false);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);
  const version = useRef(0),
    submitting = useRef(false);
  function invalidate() {
    version.current++;
    setRevision((value) => value + 1);
    setQuote(null);
    setNotice('');
  }
  useEffect(() => {
    invalidate();
  }, [cart]);
  async function submit(form: HTMLFormElement, action: 'quote' | 'checkout') {
    if (submitting.current) return;
    setNotice('');
    if (demo) {
      setNotice(
        'This is a design preview. Connect a Wyn City API key to enable checkout.',
      );
      return;
    }
    if (!cart.length) return;
    if (cart.some((line) => line.alcoholic) && !age) {
      setNotice('Confirm you are 18 or over before buying alcohol.');
      return;
    }
    if (action === 'checkout' && !form.reportValidity()) return;
    const fields = new FormData(form);
    if (fields.get('deliveryLookupPending') === '1') {
      setNotice(
        'Wait for the location lookup to finish, or edit the address manually.',
      );
      return;
    }
    const parsed = orderInput.safeParse({
      items: cartPayload(cart),
      shippingMethod: method,
      ageVerified: age,
      ...deliveryPayload(fields, method),
      ...(action === 'checkout'
        ? {
            customer: {
              firstName: fields.get('firstName'),
              lastName: fields.get('lastName'),
              email: fields.get('email'),
              phone: fields.get('phone'),
            },
          }
        : {}),
    });
    if (!parsed.success) {
      setNotice(
        action === 'quote'
          ? 'Enter a complete delivery address to calculate your total.'
          : 'Check your contact details, phone number and delivery address.',
      );
      return;
    }
    const body = parsed.data;
    const requestedVersion = version.current;
    submitting.current = true;
    setBusy(true);
    try {
      async function confirmTotal() {
        const { customer, ...quoteBody } = body;
        const response = await fetch('/api/quote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(quoteBody),
        });
        const result = await response.json();
        if (!response.ok)
          throw new Error(result.message || 'Unable to confirm the total.');
        const latest = quoteSchema.parse(result);
        if (version.current !== requestedVersion) {
          setNotice('Your checkout changed. Update the total again.');
          return false;
        }
        setQuote(latest);
        if (
          action === 'quote' ||
          !quote ||
          JSON.stringify(latest) !== JSON.stringify(quote)
        ) {
          setNotice(
            action === 'quote'
              ? 'Your latest total is ready.'
              : 'Review your confirmed total, then continue to Paystack.',
          );
          return false;
        }
        return true;
      }
      if (action === 'quote') {
        await confirmTotal();
        return;
      }
      await checkoutLock(async () => {
        const hash = await fingerprint(body);
        const saved = readAttempt(localStorage.getItem(attemptKey));
        if (saved && saved.fingerprint !== hash)
          throw new Error(
            'You have an outstanding checkout. Check its status and cancel it before starting a different attempt.',
          );
        // An existing attempt already reserved stock. Replay it directly instead
        // of quoting against its own reservation and accidentally blocking recovery.
        if (!saved && !(await confirmTotal())) return;
        const attempt = saved || {
          version: 1 as const,
          id: crypto.randomUUID(),
          fingerprint: hash,
          items: body.items,
        };
        // Persist before sending; retries and other tabs reuse this exact attempt.
        localStorage.setItem(attemptKey, JSON.stringify(attempt));
        const response = await fetch('/api/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...body, attempt: attempt.id }),
        });
        const result = await response.json();
        if (!response.ok) {
          // A definitive rejection of a newly issued key cannot have created an
          // order. Keep all replay/ambiguous failures for safe recovery.
          if (
            !saved &&
            [400, 401, 403, 409].includes(response.status) &&
            readAttempt(localStorage.getItem(attemptKey))?.id === attempt.id
          )
            localStorage.removeItem(attemptKey);
          throw new Error(
            result.message ||
              'Unable to start payment. Check your existing checkout before retrying.',
          );
        }
        const checkout = checkoutSchema.parse(result);
        localStorage.setItem(
          attemptKey,
          JSON.stringify({ ...attempt, checkoutId: checkout.id }),
        );
        if (checkout.status === 'paid') {
          window.location.assign('/checkout/return');
          return;
        }
        const url = paymentUrl(checkout.authorizationUrl);
        if (checkout.status === 'ready' && url) window.location.assign(url);
        else
          setNotice(
            'Payment setup is pending. Check your existing checkout before trying again.',
          );
      });
    } catch (error) {
      setNotice(
        error instanceof ZodError
          ? 'The store could not confirm checkout. Please try again.'
          : error instanceof DOMException
            ? 'Checkout needs browser storage. Enable it to safely keep your payment attempt.'
            : error instanceof Error
              ? error.message
              : 'Unable to process checkout. Please try again.',
      );
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  const quoting = useAutomaticQuote({
    form,
    cart,
    method,
    age,
    demo,
    busy,
    revision,
    quote,
    setQuote,
    setNotice,
  });
  return {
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
  };
}

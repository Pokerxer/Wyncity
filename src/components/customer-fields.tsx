'use client';
import DeliveryFields from './checkout/delivery-fields';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { useAccount } from './auth/auth-provider';
export default function CustomerFields({
  busy,
  method,
  setMethod,
  onChange,
}: {
  busy: boolean;
  method: string;
  setMethod: (method: string) => void;
  onChange: () => void;
}) {
  const { customer } = useAccount();
  const details = useRef<HTMLFieldSetElement>(null);
  useEffect(() => {
    if (!customer) return;
    for (const name of ['firstName', 'lastName', 'email', 'phone'] as const) {
      const input = details.current?.querySelector<HTMLInputElement>(
        `input[name="${name}"]`,
      );
      if (input && !input.value) input.value = customer[name];
    }
  }, [customer]);
  return (
    <>
      <fieldset ref={details} disabled={busy}>
        <legend>
          <span>02</span> Your details
        </legend>
        <p className="checkout-help">
          {customer ? (
            `Signed in as ${customer.email}. You can edit the details for this order.`
          ) : (
            <>
              Checkout as a guest, or{' '}
              <Link href="/sign-in?next=/checkout">sign in</Link> to use your
              saved details.
            </>
          )}
        </p>
        <div className="form-grid ui-form-grid">
          {[
            ['firstName', 'First name', 'given-name'],
            ['lastName', 'Last name', 'family-name'],
            ['email', 'Email', 'email'],
            ['phone', 'Phone', 'tel'],
          ].map(([name, label, auto]) => (
            <label key={name}>
              {label}
              <input
                name={name}
                type={
                  name === 'email' ? 'email' : name === 'phone' ? 'tel' : 'text'
                }
                autoComplete={auto}
                required
                maxLength={name === 'email' ? 254 : name === 'phone' ? 30 : 80}
              />
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset disabled={busy} onChange={onChange}>
        <legend>
          <span>03</span> How would you like your bottles?
        </legend>
        <div className="shipping-options ui-shipping-options">
          <label>
            <input
              type="radio"
              name="shippingMethod"
              checked={method === 'pickup'}
              onChange={() => {
                setMethod('pickup');
                onChange();
              }}
            />{' '}
            <span>
              Pickup<small>Collect from the store · No delivery fee</small>
            </span>
          </label>
          <label>
            <input
              type="radio"
              name="shippingMethod"
              checked={method === 'standard'}
              onChange={() => {
                setMethod('standard');
                onChange();
              }}
            />{' '}
            <span>
              Delivery<small>Send to your address · Fee calculated below</small>
            </span>
          </label>
        </div>
        {method === 'standard' && (
          <DeliveryFields disabled={busy} onChange={onChange} />
        )}
      </fieldset>
    </>
  );
}

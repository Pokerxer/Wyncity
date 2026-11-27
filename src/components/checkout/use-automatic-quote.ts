// @refresh reset
import {
  useEffect,
  useState,
  type RefObject,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { cartPayload } from '@/lib/cart';
import { deliveryPayload } from '@/lib/delivery-payload';
import { orderInput } from '@/lib/request';
import { quoteSchema } from '@/lib/checkout-contract';
import type { CartLine, Quote } from '@/lib/types';
export function useAutomaticQuote({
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
}: {
  form: RefObject<HTMLFormElement | null>;
  cart: CartLine[];
  method: string;
  age: boolean;
  demo: boolean;
  busy: boolean;
  revision: number;
  quote: Quote | null;
  setQuote: Dispatch<SetStateAction<Quote | null>>;
  setNotice: Dispatch<SetStateAction<string>>;
}) {
  const [quoting, setQuoting] = useState(false);
  useEffect(() => {
    const abort = new AbortController();
    setQuoting(false);
    if (
      quote ||
      demo ||
      busy ||
      method !== 'standard' ||
      !cart.length ||
      (cart.some((line) => line.alcoholic) && !age)
    )
      return;
    const timer = setTimeout(async () => {
      if (!form.current) return;
      const fields = new FormData(form.current);
      if (fields.get('deliveryLookupPending') === '1') return;
      const parsed = orderInput.safeParse({
        items: cartPayload(cart),
        shippingMethod: method,
        ageVerified: age,
        ...deliveryPayload(fields, method),
      });
      if (!parsed.success) return;
      setQuoting(true);
      setNotice('Updating delivery and total…');
      try {
        const response = await fetch('/api/quote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parsed.data),
          signal: abort.signal,
        });
        const result = await response.json();
        if (!response.ok)
          throw new Error(
            result.message ||
              'Unable to update the delivery total. Use Update total to retry.',
          );
        const latest = quoteSchema.parse(result);
        if (!abort.signal.aborted) {
          setQuote(latest);
          setNotice('Your latest total is ready.');
        }
      } catch (error) {
        if (!abort.signal.aborted) {
          setQuote(null);
          setNotice(
            error instanceof Error
              ? error.message
              : 'Unable to update delivery. Use Update total to retry.',
          );
        }
      } finally {
        if (!abort.signal.aborted) setQuoting(false);
      }
    }, 450);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [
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
  ]);
  return quoting;
}

import { requireCheckoutCustomer } from '@/lib/checkout-customer';
import { ApiError, drinks } from '@/lib/drinks';
import { quoteSchema } from '@/lib/checkout-contract';
import { quoteMatchesCart } from '@/lib/quote-cart';
import { orderInput } from '@/lib/request';
import { failure, guard, json, readBody } from '@/lib/route-utils';
export async function POST(request: Request) {
  try {
    guard(request);
    const identity = await requireCheckoutCustomer();
    const body = orderInput.parse(await readBody(request));
    const { customer, attempt, ...cart } = body;
    const result = quoteSchema.safeParse(
      await drinks('/cart/quote', {
        method: 'POST',
        body: cart,
        customerToken: identity?.token,
      }),
    );
    if (!result.success || !quoteMatchesCart(result.data.items, cart.items))
      throw new ApiError(
        'The store could not confirm this total. Please try again.',
        502,
      );
    return json(result.data);
  } catch (e) {
    return failure(e);
  }
}

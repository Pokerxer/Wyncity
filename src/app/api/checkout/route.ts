import { requireCheckoutCustomer } from '@/lib/checkout-customer';
import { ApiError, drinks } from '@/lib/drinks';
import { cookies } from 'next/headers';
import { checkoutSchema } from '@/lib/checkout-contract';
import { checkoutBelongsTo, readCheckoutDetails } from '@/lib/checkout-session';
import { orderInput } from '@/lib/request';
import {
  failure,
  guard,
  json,
  readBody,
  sessionSecret,
  siteOrigin,
} from '@/lib/route-utils';
import { signCheckout } from '@/lib/checkout-session';
export async function POST(request: Request) {
  try {
    guard(request);
    const identity = await requireCheckoutCustomer();
    const secret = sessionSecret();
    const parsed = orderInput.parse(await readBody(request));
    const { attempt, ...body } = parsed;
    if (!attempt || !body.customer)
      throw new ApiError(
        'Customer details and a checkout attempt are required.',
        400,
      );
    const existing = readCheckoutDetails(
      (await cookies()).get('wc_checkout')?.value,
      secret,
    );
    if (existing && !checkoutBelongsTo(existing, identity?.binding))
      throw new ApiError(
        'This checkout belongs to another customer or store connection. Sign in with the original account or contact the store.',
        403,
      );
    if (existing && existing.attempt !== attempt) {
      const current = checkoutSchema.parse(
        await drinks('/checkout/' + existing.id, {
          customerToken: identity?.token,
        }),
      );
      if (!['paid', 'cancelled'].includes(current.status))
        throw new ApiError(
          'You have an outstanding checkout. Check its status before starting another.',
          409,
        );
    }
    const raw = await drinks('/checkout', {
      method: 'POST',
      customerToken: identity?.token,
      attempt,
      body: { ...body, returnUrl: siteOrigin() + '/checkout/return' },
    });
    const validated = checkoutSchema.safeParse(raw);
    if (!validated.success)
      throw new ApiError(
        'The store could not confirm payment setup. Check your existing checkout before retrying.',
        502,
      );
    const checkout = validated.data;
    const response = json(
      checkout,
      ['pending', 'initializing', 'uncertain'].includes(checkout.status)
        ? 202
        : 200,
    );
    response.cookies.set(
      'wc_checkout',
      signCheckout(checkout.id, secret, undefined, attempt, identity?.binding),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 86400 * 7,
      },
    );
    return response;
  } catch (e) {
    return failure(e);
  }
}

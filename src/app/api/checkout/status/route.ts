import { requireCheckoutCustomer } from '@/lib/checkout-customer';
import { checkoutSchema } from '@/lib/checkout-contract';
import { cookies } from 'next/headers';
import { ApiError, drinks } from '@/lib/drinks';
import { checkoutBelongsTo, readCheckoutDetails } from '@/lib/checkout-session';
import {
  failure,
  guard,
  json,
  readBody,
  sessionSecret,
} from '@/lib/route-utils';
async function handle(action: '' | '/verify' | '/cancel') {
  const identity = await requireCheckoutCustomer();
  const saved = readCheckoutDetails(
    (await cookies()).get('wc_checkout')?.value,
    sessionSecret(),
  );
  if (!saved)
    throw new ApiError('No checkout is associated with this browser.', 404);
  if (!checkoutBelongsTo(saved, identity?.binding))
    throw new ApiError(
      'This checkout belongs to another customer or store connection. Sign in with the original account or contact the store.',
      403,
    );
  const result = checkoutSchema.safeParse(
    await drinks('/checkout/' + saved.id + action, {
      method: action ? 'POST' : 'GET',
      customerToken: identity?.token,
    }),
  );
  if (!result.success)
    throw new ApiError(
      'The store could not confirm payment status. Please try again.',
      502,
    );
  return json({ ...result.data, attempt: saved.attempt });
}
export async function GET() {
  try {
    return await handle('');
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    guard(request);
    const body = await readBody(request);
    if (
      !body ||
      Object.keys(body).length !== 1 ||
      !['verify', 'cancel'].includes(body.action)
    )
      throw new ApiError('Invalid checkout action.', 400);
    return await handle(body.action === 'verify' ? '/verify' : '/cancel');
  } catch (e) {
    return failure(e);
  }
}

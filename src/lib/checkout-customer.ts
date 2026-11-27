import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ApiError, isDemo } from './drinks';
import { openSession, sealSession, SESSION_TTL } from './auth-session';
import { currentCustomer } from './customer-auth';
import { sessionSecret } from './route-utils';
import { checkoutBinding } from './checkout-session';

async function storedCustomer() {
  const stored = openSession(
    (await cookies()).get('wyn_customer')?.value,
    sessionSecret(),
  );
  if (!stored?.token || stored.pendingMfaToken)
    throw new ApiError('Please sign in to continue to checkout.', 401);
  return stored;
}

export async function requireCheckoutPage(
  destination: '/checkout' | '/checkout/return',
) {
  if (isDemo()) return; // Isolated design preview cannot create payments.
  let target: string | undefined;
  try {
    const stored = await storedCustomer();
    try {
      // Server Components cannot persist rotated cookies. Refresh in a handler.
      await currentCustomer(stored, false);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401)
        target = '/api/auth/continue?next=' + encodeURIComponent(destination);
      else throw error;
    }
  } catch (error) {
    if (error instanceof ApiError && [401, 403].includes(error.status))
      target = '/sign-in?next=' + encodeURIComponent(destination);
    else throw error;
  }
  if (target) redirect(target);
}

export async function requireCheckoutCustomer() {
  if (isDemo()) return;
  const stored = await storedCustomer();
  const result = await currentCustomer(stored);
  const tenantId = result.session.tenantId;
  if (!tenantId) throw new ApiError('Please sign in to this store again.', 403);
  if (result.session !== stored)
    (await cookies()).set(
      'wyn_customer',
      sealSession(result.session, sessionSecret()),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: SESSION_TTL,
      },
    );
  return {
    customer: result.customer,
    token: result.session.token,
    binding: checkoutBinding(
      result.customer.id,
      tenantId,
      process.env.DRINKSHARBOUR_API_KEY || '',
    ),
  };
}

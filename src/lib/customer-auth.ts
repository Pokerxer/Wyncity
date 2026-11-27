import 'server-only';
import { z } from 'zod';
import { ApiError, isDemo } from './drinks';
import { publicCustomer } from './auth-contract';
import type { CustomerSession } from './auth-session';
export async function customerApi(
  path: string,
  body?: unknown,
  token?: string,
): Promise<unknown> {
  if (isDemo())
    throw new ApiError('Accounts are disabled in design preview.', 409);
  const base = process.env.DRINKSHARBOUR_API_URL?.replace(/\/$/, '');
  const key = process.env.DRINKSHARBOUR_API_KEY;
  if (!base || !key)
    throw new ApiError('Customer accounts have not been configured.', 503);
  let response: Response;
  try {
    response = await fetch(base + '/customers' + path, {
      method: body === undefined ? 'GET' : 'POST',
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
        ...(token ? { 'X-Customer-Token': token } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new ApiError(
      'Accounts are temporarily unavailable. Please try again.',
      503,
    );
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success)
    throw new ApiError(
      response.status < 500
        ? result?.message || 'Unable to complete this request.'
        : 'Accounts are temporarily unavailable. Please try again.',
      response.status || 502,
    );
  return result.data;
}
const credentials = z.object({
  token: z.string().min(1),
  refreshToken: z.string().min(1),
});
const identity = z.object({
  tenantId: z.string().min(1),
  role: z.literal('customer'),
});
function checkedCustomer(value: unknown, tenantId?: string) {
  const role = z.object({ role: z.string() }).safeParse(value);
  if (role.success && role.data.role !== 'customer')
    throw new ApiError(
      'Please use a customer account to sign in to this store.',
      403,
    );
  const data = identity.safeParse(value);
  if (!data.success || (tenantId && data.data.tenantId !== tenantId))
    throw new ApiError('Please sign in to this store again.', 403);
  try {
    return { customer: publicCustomer(value), tenantId: data.data.tenantId };
  } catch {
    throw new ApiError('This customer account is no longer available.', 403);
  }
}
export async function acceptedLogin(value: unknown) {
  const data = credentials.extend({ user: z.unknown() }).parse(value);
  try {
    const supplied = checkedCustomer(data.user);
    // Even a newly returned access token may have expired in transit; use the
    // same rotating refresh flow as an existing session before accepting it.
    const validated = await currentCustomer({
      token: data.token,
      refreshToken: data.refreshToken,
      tenantId: supplied.tenantId,
    });
    if (supplied.customer.id !== validated.customer.id)
      throw new ApiError('Invalid store session.', 403);
    return validated;
  } catch (error) {
    await customerApi('/logout', { refreshToken: data.refreshToken }).catch(
      () => null,
    );
    throw error;
  }
}
export async function currentCustomer(session: CustomerSession, refresh = true) {
  if (!session.token || !session.tenantId)
    throw new ApiError('Please sign in to continue.', 401);
  try {
    return {
      customer: checkedCustomer(
        await customerApi('/me', undefined, session.token),
        session.tenantId,
      ).customer,
      session,
    };
  } catch (error) {
    if (
      !refresh ||
      !(error instanceof ApiError) ||
      error.status !== 401 ||
      !session.refreshToken
    )
      throw error;
    const refreshed = credentials.parse(
      await customerApi('/refresh-token', {
        refreshToken: session.refreshToken,
      }),
    );
    const checked = checkedCustomer(
      await customerApi('/me', undefined, refreshed.token),
      session.tenantId,
    );
    return {
      customer: checked.customer,
      session: { ...refreshed, tenantId: checked.tenantId },
    };
  }
}

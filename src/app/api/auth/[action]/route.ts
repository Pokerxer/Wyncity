import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiError } from '@/lib/drinks';
import { authInput } from '@/lib/auth-contract';
import {
  openSession,
  sealSession,
  SESSION_TTL,
  type CustomerSession,
} from '@/lib/auth-session';
import {
  acceptedLogin,
  currentCustomer,
  customerApi,
} from '@/lib/customer-auth';
import {
  failure,
  guard,
  json,
  readBody,
  sessionSecret,
} from '@/lib/route-utils';
export const runtime = 'nodejs';
const COOKIE = 'wyn_customer';
type Context = { params: Promise<{ action: string }> };
async function session() {
  return openSession((await cookies()).get(COOKIE)?.value, sessionSecret());
}
async function save(value: CustomerSession | null) {
  const sealed = value ? sealSession(value, sessionSecret()) : '';
  if (sealed.length > 3800)
    throw new ApiError('Unable to create a secure account session.', 502);
  (await cookies()).set(COOKIE, sealed, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: value ? (value.pendingMfaToken ? 300 : SESSION_TTL) : 0,
  });
}
function authFailure(error: unknown) {
  if (error instanceof z.ZodError)
    return json(
      { message: error.issues[0]?.message || 'Check your account details.' },
      400,
    );
  return failure(error);
}
export async function GET(request: Request, context: Context) {
  const action = (await context.params).action;
  const continuation = action === 'continue';
  const next = new URL(request.url).searchParams.get('next');
  const destination = next === '/checkout/return' ? next : '/checkout';
  const go = (path: string) => {
    const response = NextResponse.redirect(new URL(path, request.url));
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  };
  const login = () => go('/sign-in?next=' + encodeURIComponent(destination));
  if (action !== 'session' && !continuation)
    return json({ message: 'Not found.' }, 404);
  try {
    const stored = await session();
    if (!stored) {
      await save(null);
      return continuation ? login() : json({ customer: null }, 401);
    }
    if (stored.pendingMfaToken)
      return continuation ? login() : json({ customer: null }, 401);
    const result = await currentCustomer(stored);
    if (result.session !== stored) await save(result.session);
    return continuation ? go(destination) : json({ customer: result.customer });
  } catch (error) {
    if (error instanceof ApiError && [400, 401, 403].includes(error.status))
      await save(null);
    if (
      continuation &&
      error instanceof ApiError &&
      [400, 401, 403].includes(error.status)
    )
      return login();
    return authFailure(error);
  }
}
export async function POST(request: Request, context: Context) {
  try {
    guard(request);
    const action = (await context.params).action;
    if (
      ![
        'sign-in',
        'sign-up',
        'sign-out',
        'mfa',
        'forgot-password',
        'reset-password',
        'verify-email',
        'resend-verification',
      ].includes(action)
    )
      return json({ message: 'Not found.' }, 404);
    const body = authInput(action, await readBody(request));
    if (action === 'sign-out') {
      const stored = await session();
      try {
        if (stored?.token) {
          const result = await currentCustomer(stored);
          await customerApi(
            '/logout',
            { refreshToken: result.session.refreshToken },
            result.session.token,
          );
        }
      } finally {
        await save(null);
      }
      return json({ message: 'Signed out.' });
    }
    if (action === 'sign-in' || action === 'sign-up' || action === 'mfa') {
      let result: unknown;
      if (action === 'mfa') {
        const stored = await session();
        if (!stored?.pendingMfaToken)
          throw new ApiError(
            'Your sign-in attempt expired. Please start again.',
            401,
          );
        result = await customerApi('/mfa/verify', {
          code: body.code,
          pendingMfaToken: stored.pendingMfaToken,
        });
      } else
        result = await customerApi(
          action === 'sign-in' ? '/login' : '/register',
          body,
        );
      const pending = z
        .object({
          mfaRequired: z.literal(true),
          pendingMfaToken: z.string().min(1),
          tenantId: z.string().min(1),
        })
        .safeParse(result);
      if (pending.success) {
        await save({
          tenantId: pending.data.tenantId,
          token: '',
          refreshToken: '',
          pendingMfaToken: pending.data.pendingMfaToken,
        });
        return json({ requiresMfa: true });
      }
      const accepted = await acceptedLogin(result);
      await save(accepted.session);
      return json({
        customer: accepted.customer,
        requiresEmailVerification:
          action === 'sign-up' && !accepted.customer.isEmailVerified,
      });
    }
    if (action === 'reset-password') {
      await customerApi(`/reset-password/${encodeURIComponent(body.token)}`, {
        newPassword: body.password,
      });
      await save(null);
      return json({
        message: 'Password updated. Sign in with your new password.',
      });
    }
    await customerApi(
      `/${action}`,
      action === 'forgot-password'
        ? { ...body, returnOrigin: new URL(request.url).origin }
        : body,
    );
    return json({
      message:
        action === 'forgot-password'
          ? 'If an account with that email exists, a password reset link has been sent. Follow the link to reset your customer account password.'
          : action === 'verify-email'
            ? 'Email verified.'
            : 'A new verification code has been requested. Check your inbox.',
    });
  } catch (error) {
    return authFailure(error);
  }
}

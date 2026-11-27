'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import { authInput, safeReturn, type AuthAction } from '@/lib/auth-contract';
import { accountRequest, useAccount } from './auth-provider';
import PasswordField from './password-field';
type Mode =
  | 'sign-in'
  | 'sign-up'
  | 'forgot-password'
  | 'reset-password'
  | 'verify-email';
const labels = {
  'sign-in': 'Sign in',
  'sign-up': 'Create account',
  'forgot-password': 'Send reset link',
  'reset-password': 'Save new password',
  'verify-email': 'Verify email',
};
export default function AuthForm({
  mode,
  next = '/account',
  token = '',
  reset = false,
}: {
  mode: Mode;
  next?: string;
  token?: string;
  reset?: boolean;
}) {
  const router = useRouter(),
    { customer, ready, refresh } = useAccount();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(
      reset ? 'Password updated. Sign in with your new password.' : '',
    );
  const [mfa, setMfa] = useState(false);
  const destination = safeReturn(next);
  const submitted = useRef(false);
  useEffect(() => {
    if (
      !submitted.current &&
      ready &&
      customer &&
      (mode === 'sign-in' || mode === 'sign-up')
    )
      router.replace(destination);
  }, [ready, customer, mode, router, destination]);
  async function submit(form: HTMLFormElement, resend = false) {
    setError('');
    setNotice('');
    const values = Object.fromEntries(new FormData(form).entries()) as Record<
      string,
      string
    >;
    const action: AuthAction = resend
      ? 'resend-verification'
      : mfa
        ? 'mfa'
        : mode;
    if (mode === 'reset-password') values.token = token;
    if (resend) {
      delete values.code;
    }
    // Validate confirmation locally before omitting it from the backend payload.
    try {
      authInput(action, values);
    } catch (e) {
      setError(
        e instanceof z.ZodError
          ? e.issues[0]?.message || 'Check your details.'
          : 'Check your details.',
      );
      return;
    }
    submitted.current = true;
    setBusy(true);
    try {
      const result = await accountRequest(action, values);
      if (result.requiresMfa) {
        setMfa(true);
        return;
      }
      if (mode === 'sign-in' || mode === 'sign-up') {
        await refresh();
        router.replace(
          result.requiresEmailVerification
            ? `/verify-email?next=${encodeURIComponent(destination)}`
            : destination,
        );
      } else if (mode === 'verify-email' && !resend) {
        const current = await refresh();
        router.replace(current ? destination : '/sign-in');
      } else if (mode === 'reset-password') router.replace('/sign-in?reset=1');
      else setNotice(result.message || 'Request received.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }
  const fresh = mode === 'sign-up' || mode === 'reset-password';
  return (
    <>
      <form
        className="ui-auth-form"
        method="post"
        onSubmit={(e) => {
          e.preventDefault();
          void submit(e.currentTarget);
        }}
      >
        <fieldset disabled={busy || !ready}>
          {mfa ? (
            <>
              <p>Enter the code from your authenticator, or a backup code.</p>
              <label className="ui-auth-field">
                Authentication code
                <input
                  name="code"
                  autoComplete="one-time-code"
                  minLength={6}
                  maxLength={8}
                  required
                  autoFocus
                />
              </label>
            </>
          ) : (
            <>
              {mode === 'sign-up' && (
                <div className="ui-auth-name-grid">
                  <label className="ui-auth-field">
                    First name
                    <input
                      name="firstName"
                      autoComplete="given-name"
                      maxLength={50}
                      required
                    />
                  </label>
                  <label className="ui-auth-field">
                    Last name
                    <input
                      name="lastName"
                      autoComplete="family-name"
                      maxLength={50}
                      required
                    />
                  </label>
                </div>
              )}
              {mode !== 'reset-password' && (
                <label className="ui-auth-field">
                  Email address
                  <input
                    key={mode === 'verify-email' ? customer?.email : mode}
                    name="email"
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    defaultValue={
                      mode === 'verify-email' ? customer?.email : ''
                    }
                    required
                  />
                </label>
              )}
              {(mode === 'sign-in' || fresh) && (
                <PasswordField
                  fresh={fresh}
                  label={
                    mode === 'reset-password' ? 'New password' : 'Password'
                  }
                />
              )}
              {fresh && (
                <>
                  <p className="ui-auth-hint">
                    At least 8 characters, with uppercase, lowercase, a number
                    and a special character (@$!%*?&).
                  </p>
                  <PasswordField
                    label="Confirm password"
                    name="confirmPassword"
                    fresh
                  />
                </>
              )}
              {mode === 'verify-email' && (
                <label className="ui-auth-field">
                  Verification code
                  <input
                    name="code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    minLength={6}
                    maxLength={6}
                    required
                  />
                </label>
              )}
            </>
          )}
          {mode === 'sign-in' && !mfa && (
            <Link href="/forgot-password" className="ui-auth-inline">
              Forgot password?
            </Link>
          )}
          {error && (
            <p role="alert" className="ui-auth-error">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="ui-auth-notice">
              {notice}
            </p>
          )}
          <button
            className="button ui-button ui-auth-submit"
            type="submit"
            disabled={mode === 'reset-password' && !token}
          >
            {busy ? 'Please wait…' : mfa ? 'Verify and sign in' : labels[mode]}
            <span aria-hidden="true">↗</span>
          </button>
          {mode === 'verify-email' && (
            <button
              className="ui-auth-inline"
              type="button"
              onClick={(e) => {
                if (e.currentTarget.form)
                  void submit(e.currentTarget.form, true);
              }}
            >
              Send another code
            </button>
          )}
          {mfa && (
            <button
              className="ui-auth-inline"
              type="button"
              onClick={() => {
                setMfa(false);
                setError('');
              }}
            >
              Start again
            </button>
          )}
        </fieldset>
      </form>
      {mode === 'reset-password' && !token && (
        <p role="alert" className="ui-auth-error">
          Open the password reset link from your email to continue.
        </p>
      )}
      <p className="ui-auth-switch">
        {mode === 'sign-in' ? (
          <>
            New to Wyn City?{' '}
            <Link href={`/sign-up?next=${encodeURIComponent(destination)}`}>
              Create an account
            </Link>
          </>
        ) : mode === 'sign-up' ? (
          <>
            Already have an account?{' '}
            <Link href={`/sign-in?next=${encodeURIComponent(destination)}`}>
              Sign in
            </Link>
          </>
        ) : (
          <Link href="/sign-in">Back to sign in</Link>
        )}
      </p>
      <p className="ui-auth-guest">
        <Link href="/shop">Continue browsing as a guest →</Link>
      </p>
    </>
  );
}

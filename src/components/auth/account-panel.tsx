'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { accountRequest, useAccount } from './auth-provider';
export default function AccountPanel() {
  const { customer, ready, error, refresh } = useAccount(),
    router = useRouter();
  const leaving = useRef(false);
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState('');
  useEffect(() => {
    if (!leaving.current && ready && !customer && !error)
      router.replace('/sign-in?next=/account');
  }, [ready, customer, error, router]);
  async function signOut() {
    leaving.current = true;
    setBusy(true);
    setNotice('');
    try {
      await accountRequest('sign-out', {});
      await refresh();
      router.replace('/sign-in');
    } catch (e) {
      const current = await refresh();
      if (!current) router.replace('/sign-in');
      else leaving.current = false;
      setNotice(
        e instanceof Error
          ? e.message
          : 'Unable to sign out. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  }
  if (error)
    return (
      <div className="ui-auth-panel">
        <h1>Your account</h1>
        <p role="alert">{error}</p>
        <button className="button ui-button" onClick={() => void refresh()}>
          Try again
        </button>
      </div>
    );
  if (!ready || !customer)
    return (
      <div className="ui-auth-panel" role="status">
        Loading your account…
      </div>
    );
  return (
    <div className="ui-auth-panel ui-account-panel">
      <p className="ui-auth-eyebrow">YOUR WYN CITY</p>
      <h1>Hello, {customer.firstName}.</h1>
      <p className="ui-auth-description">Welcome back to the collection.</p>
      <dl className="ui-account-details">
        <div>
          <dt>Name</dt>
          <dd>
            {customer.firstName} {customer.lastName}
          </dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>{customer.email}</dd>
        </div>
        {customer.phone && (
          <div>
            <dt>Phone</dt>
            <dd>{customer.phone}</dd>
          </div>
        )}
        <div>
          <dt>Email status</dt>
          <dd>
            {customer.isEmailVerified ? (
              'Email verified'
            ) : (
              <Link href="/verify-email">Verify your email →</Link>
            )}
          </dd>
        </div>
      </dl>
      <Link href="/shop" className="button ui-button">
        Explore the collection ↗
      </Link>
      <button
        className="ui-auth-inline"
        type="button"
        onClick={() => void signOut()}
        disabled={busy}
      >
        {busy ? 'Signing out…' : 'Sign out'}
      </button>
      {notice && <p role="alert">{notice}</p>}
    </div>
  );
}

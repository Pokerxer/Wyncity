'use client';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { Customer } from '@/lib/auth-contract';
export async function accountRequest(
  action: string,
  body: Record<string, string>,
) {
  const response = await fetch(`/api/auth/${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok)
    throw new Error(
      data?.message || 'Unable to complete this request. Please try again.',
    );
  return data as {
    customer?: Customer;
    requiresMfa?: boolean;
    requiresEmailVerification?: boolean;
    message?: string;
  };
}
type AccountState = {
  customer: Customer | null;
  ready: boolean;
  error: string;
  refresh: () => Promise<Customer | null>;
};
const AccountContext = createContext<AccountState | null>(null);
export default function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [ready, setReady] = useState(false),
    [error, setError] = useState('');
  const pending = useRef<Promise<Customer | null> | null>(null);
  const refresh = useCallback(() => {
    if (pending.current) return pending.current;
    pending.current = (async () => {
      try {
        const response = await fetch('/api/auth/session', {
          cache: 'no-store',
        });
        const data = await response.json().catch(() => null);
        if (response.status !== 401 && !response.ok)
          throw new Error(data?.message || 'Unable to load your account.');
        const next = response.ok ? data?.customer || null : null;
        setCustomer(next);
        setError('');
        return next;
      } catch (e) {
        setError(
          e instanceof Error ? e.message : 'Unable to load your account.',
        );
        return null;
      } finally {
        setReady(true);
        pending.current = null;
      }
    })();
    return pending.current;
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  useEffect(() => {
    const update = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, [refresh]);
  return (
    <AccountContext.Provider value={{ customer, ready, error, refresh }}>
      {children}
    </AccountContext.Provider>
  );
}
export function useAccount() {
  const value = useContext(AccountContext);
  if (!value) throw new Error('Account provider is missing.');
  return value;
}

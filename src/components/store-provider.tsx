'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { Provider } from 'react-redux';
import { makeStore } from '@/store/store';
import CartModal from '@/components/cart-modal';

export default function StoreProvider({ children, storageKey }: { children: ReactNode; storageKey: string }) {
  const instance = useRef<ReturnType<typeof makeStore> | null>(null);
  if (!instance.current) instance.current = makeStore(storageKey);
  const runtime = instance.current;
  useEffect(() => runtime.start(), [runtime]);
  return <Provider store={runtime.store} serverState={runtime.initialState}>{children}<CartModal /></Provider>;
}

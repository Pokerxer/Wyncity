import type { TypedStartListening } from '@reduxjs/toolkit';
import { cartActions } from './cartSlice';
import type { AppDispatch, RootState, AppStore } from './store';
import type { CartSnapshot } from '@/lib/cart';
const idsOf = (state: RootState) => [...new Set(state.cart.cart.map(line => line.subProductId))].sort().join(',');

/** Browser effects live in listener middleware, never reducers or payment code. */
export function registerCartListeners(start: TypedStartListening<RootState, AppDispatch>, storageKey: string) {
  start({ predicate: (_action, current, previous) => current.cart.ready &&
    (current.cart.cart !== previous.cart.cart || !previous.cart.ready),
    effect: (_action, api) => {
      try {
        const saved = JSON.stringify(api.getState().cart.cart);
        if (localStorage.getItem(storageKey) !== saved) localStorage.setItem(storageKey, saved);
      } catch { /* In-memory cart remains usable. */ }
    },
  });
  start({ predicate: (_action, current, previous) => current.cart.ready &&
    (!previous.cart.ready || idsOf(current) !== idsOf(previous) || (current.cart.isOpen && !previous.cart.isOpen) || current.cart.revision !== previous.cart.revision),
    effect: async (_action, api) => {
      api.cancelActiveListeners();
      const ids = idsOf(api.getState()).split(',').filter(Boolean);
      if (!ids.length) { api.dispatch(cartActions.checkEmpty()); return; }
      const query = new URLSearchParams();
      ids.forEach(id => query.append('id', id));
      api.dispatch(cartActions.checkingStarted());
      try {
        const response = await fetch(`/api/cart-state?${query}`, { signal: api.signal, cache: 'no-store' });
        if (!response.ok) throw new Error('Stock unavailable');
        const snapshot = await response.json() as CartSnapshot;
        if (!api.signal.aborted) api.dispatch(cartActions.reconciled({ ids, snapshot }));
      } catch { if (!api.signal.aborted) api.dispatch(cartActions.checkFailed()); }
      finally { if (!api.signal.aborted) api.dispatch(cartActions.checkingFinished()); }
    },
  });
}
export function startCartRuntime(store: AppStore, storageKey: string) {
  const read = (value: string | null) => {
    let parsed: unknown = [];
    try { parsed = JSON.parse(value || '[]'); } catch { /* Invalid saved cart is empty. */ }
    store.dispatch(cartActions.restored(parsed));
  };
  const alreadyReady = store.getState().cart.ready;
  try { read(localStorage.getItem(storageKey)); } catch { read(null); }
  if (alreadyReady) store.dispatch(cartActions.focused());
  const sync = (event: StorageEvent) => {
    if (event.storageArea === localStorage && (event.key === storageKey || event.key === null)) read(event.newValue);
  };
  const focus = () => store.dispatch(cartActions.focused());
  window.addEventListener('storage', sync);
  window.addEventListener('focus', focus);
  return () => { window.removeEventListener('storage', sync); window.removeEventListener('focus', focus); };
}

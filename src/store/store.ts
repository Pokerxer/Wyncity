import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import { cartSlice } from './cartSlice';
import { registerCartListeners, startCartRuntime } from './cartRuntime';

/** A new store per provider/request; never a server module singleton. */
export function makeStore(storageKey: string) {
  const listener = createListenerMiddleware();
  const store = configureStore({ reducer: { cart: cartSlice.reducer },
    middleware: getDefault => getDefault().prepend(listener.middleware) });
  return { store, initialState: store.getState(), start: () => {
    registerCartListeners(listener.startListening.withTypes<RootState, AppDispatch>(), storageKey);
    const stopBrowserEvents = startCartRuntime(store, storageKey);
    return () => { stopBrowserEvents(); listener.clearListeners(); };
  } };
}
export type AppStore = ReturnType<typeof configureCartStore>;
// Keep inference independent of makeStore's listener registration.
function configureCartStore() { return configureStore({ reducer: { cart: cartSlice.reducer } }); }
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];

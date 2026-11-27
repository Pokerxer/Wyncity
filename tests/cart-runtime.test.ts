import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import { cartSlice, cartActions } from '../src/store/cartSlice';
import { registerCartListeners } from '../src/store/cartRuntime';
import type { RootState, AppDispatch } from '../src/store/store';

test('closing the cart does not restart or cancel a stock check; opening and focus still refresh', async context => {
  const signals: AbortSignal[] = [];
  context.mock.method(globalThis, 'fetch', async (_url: unknown, options: RequestInit) => {
    signals.push(options.signal as AbortSignal);
    await setImmediate();
    return Response.json({ bottle: { options: [{ sizeId: '75', label: '75cl', price: 100, maximum: 3 }] } });
  });
  const listener = createListenerMiddleware();
  const store = configureStore({ reducer: { cart: cartSlice.reducer }, middleware: defaults => defaults().prepend(listener.middleware) });
  registerCartListeners(listener.startListening.withTypes<RootState, AppDispatch>(), 'test-cart');
  const finish = async () => { await setImmediate(); await setImmediate(); };
  try {
    store.dispatch(cartActions.restored([{ subProductId: 'bottle', sizeId: '75', name: 'Bottle', label: '75cl', price: 100, quantity: 1, maximum: 3, alcoholic: true }]));
    await finish();
    assert.equal(signals.length, 1);
    store.dispatch(cartActions.opened());
    assert.equal(store.getState().cart.checking, true);
    store.dispatch(cartActions.closed());
    assert.equal(signals.length, 2);
    assert.equal(signals[1].aborted, false);
    await finish();
    assert.equal(store.getState().cart.checking, false);
    store.dispatch(cartActions.focused());
    await finish();
    assert.equal(signals.length, 3);
    assert.equal(store.getState().cart.cart[0].maximum, 3);
  } finally { listener.clearListeners(); }
});

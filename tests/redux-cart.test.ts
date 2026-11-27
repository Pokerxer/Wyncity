import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cartSlice, cartActions, selectCount, selectSubtotal, selectCanIncrease, selectStockLimit } from '../src/store/cartSlice';
import type { CartLine } from '../src/lib/types';
const line: CartLine = { subProductId: 'bottle', sizeId: '75', name: 'Bottle', label: '75cl', price: 100, quantity: 1, maximum: 3, alcoholic: true };
test('Redux cart starts isolated and hydration-gated, restores and derives totals', () => {
  const initial = cartSlice.reducer(undefined, { type: 'init' });
  assert.equal(selectCanIncrease({ cart: initial }), false);
  const ready = cartSlice.reducer(initial, cartActions.restored([line, line]));
  assert.equal(selectCount({ cart: ready }), 2);
  assert.equal(selectSubtotal({ cart: ready }), 200);
  assert.equal(initial.cart.length, 0);
});
test('Redux reconciliation owns refreshed limits and blocks increases during failed checks', () => {
  let state = cartSlice.reducer(undefined, cartActions.restored([{ ...line, quantity: 3 }]));
  state = cartSlice.reducer(state, cartActions.checkingStarted());
  state = cartSlice.reducer(state, cartActions.added(line));
  assert.equal(state.cart[0].quantity, 3);
  state = cartSlice.reducer(state, cartActions.reconciled({ ids: ['bottle'], snapshot: { bottle: { options: [{ sizeId: '75', label: '75cl', price: 120, maximum: 2 }] } } }));
  assert.equal(state.cart[0].quantity, 2);
  assert.equal(selectStockLimit({ cart: state }, 'bottle', '75', 99), 2);
  assert.ok(state.stockNotice);
  state = cartSlice.reducer(state, cartActions.checkingFinished());
  state = cartSlice.reducer(state, cartActions.checkFailed());
  assert.equal(selectCanIncrease({ cart: state }), false);
  state = cartSlice.reducer(state, cartActions.updated({ index: 0, quantity: 1 }));
  assert.equal(state.cart[0].quantity, 1);
  state = cartSlice.reducer(state, cartActions.updated({ index: 0, quantity: 0 }));
  assert.equal(state.cart.length, 0);
});
test('Redux snapshots prevent stale offers restoring unavailable sizes', () => {
  let state = cartSlice.reducer(undefined, cartActions.restored([line]));
  state = cartSlice.reducer(state, cartActions.reconciled({ ids: ['bottle'], snapshot: {} }));
  state = cartSlice.reducer(state, cartActions.added(line));
  assert.equal(state.cart.length, 0);
  assert.equal(selectStockLimit({ cart: state }, 'bottle', '75', 99), 0);
});

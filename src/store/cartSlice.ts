import {
  createSelector,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit';
import {
  addToCart,
  restoreCart,
  updateQuantity,
  reconcileCart,
  type CartSnapshot,
} from '@/lib/cart';
import { removePurchased, type PurchasedLine } from '@/lib/checkout-cart';
import type { CartLine } from '@/lib/types';

export type CartState = {
  cart: CartLine[];
  ready: boolean;
  isOpen: boolean;
  checking: boolean;
  stockError: boolean;
  stockNotice: string;
  snapshot: CartSnapshot;
  revision: number;
};
const initialState: CartState = {
  cart: [],
  ready: false,
  isOpen: false,
  checking: false,
  stockError: false,
  stockNotice: '',
  snapshot: {},
  revision: 0,
};
const canChange = (state: CartState) =>
  state.ready && !state.checking && !state.stockError;
export const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    restored(state, action: PayloadAction<unknown>) {
      state.cart = restoreCart(action.payload);
      state.ready = true;
    },
    added(state, action: PayloadAction<CartLine>) {
      if (!canChange(state)) return;
      const product = state.snapshot[action.payload.subProductId];
      const line = product
        ? reconcileCart([action.payload], {
            [action.payload.subProductId]: product,
          })[0]
        : action.payload;
      if (line) state.cart = addToCart(state.cart, line);
    },
    updated(state, action: PayloadAction<{ index: number; quantity: number }>) {
      const { index, quantity } = action.payload;
      if (!canChange(state) && quantity > (state.cart[index]?.quantity ?? 0))
        return;
      state.cart = updateQuantity(state.cart, index, quantity);
    },
    purchased(state, action: PayloadAction<PurchasedLine[]>) {
      state.cart = removePurchased(state.cart, action.payload);
    },
    cleared(state) {
      state.cart = [];
    },
    opened(state) {
      state.isOpen = true;
    },
    closed(state) {
      state.isOpen = false;
    },
    focused(state) {
      state.revision += 1;
    },
    checkingStarted(state) {
      state.checking = true;
    },
    checkingFinished(state) {
      state.checking = false;
    },
    checkFailed(state) {
      state.stockError = true;
    },
    checkEmpty(state) {
      state.checking = false;
      state.stockError = false;
    },
    reconciled(
      state,
      action: PayloadAction<{ ids: string[]; snapshot: CartSnapshot }>,
    ) {
      const { ids, snapshot } = action.payload;
      ids.forEach((id) => {
        state.snapshot[id] = snapshot[id] || { options: [] };
      });
      const next = reconcileCart(state.cart, snapshot);
      if (
        state.cart.some(
          (line) =>
            !next.some(
              (item) =>
                item.subProductId === line.subProductId &&
                item.sizeId === line.sizeId &&
                item.quantity === line.quantity,
            ),
        )
      )
        state.stockNotice =
          'Your cart was adjusted to match the latest availability.';
      if (JSON.stringify(state.cart) !== JSON.stringify(next))
        state.cart = next;
      state.stockError = false;
    },
  },
});
export const cartActions = cartSlice.actions;
const state = (root: { cart: CartState }) => root.cart;
export const selectLines = (root: { cart: CartState }) => root.cart.cart;
export const selectCount = createSelector(selectLines, (cart) =>
  cart.reduce((total, line) => total + line.quantity, 0),
);
export const selectSubtotal = createSelector(selectLines, (cart) =>
  cart.reduce((total, line) => total + line.quantity * line.price, 0),
);
export const selectCanIncrease = createSelector(state, canChange);
export const selectStockNotice = createSelector(state, (cart) =>
  cart.stockError
    ? 'Stock could not be checked. Reopen the cart to retry.'
    : cart.stockNotice,
);
export const selectStockLimit = (
  root: { cart: CartState },
  id: string,
  sizeId: string | undefined,
  fallback: number,
) => {
  const product = root.cart.snapshot[id];
  return product
    ? (product.options.find((option) => option.sizeId === sizeId)?.maximum ?? 0)
    : fallback;
};

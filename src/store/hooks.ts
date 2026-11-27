'use client';
import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from './store';
import {
  cartActions,
  selectCount,
  selectSubtotal,
  selectCanIncrease,
  selectStockNotice,
} from './cartSlice';
import type { PurchasedLine } from '@/lib/checkout-cart';
import type { CartLine } from '@/lib/types';
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

/** Idiomatic selector/action bindings; all state belongs to the Redux slice. */
export function useCart() {
  const dispatch = useAppDispatch();
  const cart = useAppSelector((root) => root.cart.cart);
  const ready = useAppSelector((root) => root.cart.ready);
  const isOpen = useAppSelector((root) => root.cart.isOpen);
  const snapshot = useAppSelector((root) => root.cart.snapshot);
  const count = useAppSelector(selectCount);
  const subtotal = useAppSelector(selectSubtotal);
  const canIncrease = useAppSelector(selectCanIncrease);
  const stockNotice = useAppSelector(selectStockNotice);
  const stockLimit = useCallback(
    (id: string, sizeId: string | undefined, fallback: number) => {
      const product = snapshot[id];
      return product
        ? (product.options.find((option) => option.sizeId === sizeId)
            ?.maximum ?? 0)
        : fallback;
    },
    [snapshot],
  );
  const add = useCallback(
    (line: CartLine) => {
      dispatch(cartActions.added(line));
    },
    [dispatch],
  );
  const update = useCallback(
    (index: number, quantity: number) => {
      dispatch(cartActions.updated({ index, quantity }));
    },
    [dispatch],
  );
  const completePurchase = useCallback(
    (items: PurchasedLine[]) => {
      dispatch(cartActions.purchased(items));
    },
    [dispatch],
  );
  const clear = useCallback(() => {
    dispatch(cartActions.cleared());
  }, [dispatch]);
  const openCart = useCallback(() => {
    dispatch(cartActions.opened());
  }, [dispatch]);
  const closeCart = useCallback(() => {
    dispatch(cartActions.closed());
  }, [dispatch]);
  return {
    cart,
    ready,
    isOpen,
    count,
    subtotal,
    canIncrease,
    stockNotice,
    stockLimit,
    completePurchase,
    add,
    update,
    clear,
    openCart,
    closeCart,
  };
}

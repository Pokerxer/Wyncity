'use client';
import { useEffect, useRef, type RefObject } from 'react';

export function useCartDialog(dialog: RefObject<HTMLDialogElement | null>, open: boolean) {
  const focus = useRef<HTMLElement | null>(null);
  const overflow = useRef('');
  const locked = useRef(false);
  const restore = () => {
    if (!locked.current) return;
    document.body.style.overflow = overflow.current;
    locked.current = false;
    const target = focus.current?.isConnected && !focus.current.hasAttribute('disabled') ? focus.current :
      document.querySelector<HTMLElement>('.cart-link');
    target?.focus();
  };
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let animation: Animation | undefined;
    if (open) {
      if (!locked.current) {
        focus.current = document.activeElement as HTMLElement | null;
        overflow.current = document.body.style.overflow;
        locked.current = true;
      }
      if (!node.open) node.showModal();
      document.body.style.overflow = 'hidden';
      node.dataset.phase = 'open';
      if (!reduced) animation = node.animate([
        { transform: 'translateX(100%)', opacity: .6 },
        { transform: 'translateX(0)', opacity: 1 },
      ], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' });
    } else if (node.open) {
      const close = () => { node.close(); delete node.dataset.phase; restore(); };
      node.dataset.phase = 'closing';
      if (reduced) close();
      else {
        animation = node.animate([{ transform: 'translateX(0)', opacity: 1 },
          { transform: 'translateX(100%)', opacity: .6 }], { duration: 220, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
        animation.finished.then(close).catch(() => {});
      }
    }
    return () => animation?.cancel();
    // The refs own each open/close session; restoration runs after the exit finishes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, dialog]);
  useEffect(() => () => { dialog.current?.close(); restore(); }, [dialog]);
}

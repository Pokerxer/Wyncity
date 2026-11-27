'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { naira } from '@/lib/types';
import CartThumbnail from './cart-thumbnail';
import { useCartDialog } from './use-cart-dialog';
import { useCart } from '@/store/hooks';
import CartSkeleton from './loading/cart-skeleton';

export default function CartModal() {
  const { cart, count, subtotal, ready, canIncrease, stockNotice, isOpen, closeCart, update } = useCart();
  const dialog = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const previousPath = useRef(pathname);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (previousPath.current !== pathname) closeCart();
    previousPath.current = pathname;
  }, [pathname, closeCart]);
  useCartDialog(dialog, isOpen);
  return (
    <dialog ref={dialog} id="cart-modal" className="cart-modal ui-cart-modal" aria-labelledby="cart-title"
      onCancel={event => { event.preventDefault(); closeCart(); }}
      onClick={event => { if (event.target === event.currentTarget) {
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeCart();
      } }}>
      <div className="cart-modal-header ui-cart-modal-header">
        <div><p className="eyebrow ui-eyebrow">YOUR SELECTION</p><h2 id="cart-title">Your cart <span>({count})</span></h2></div>
        <button type="button" className="cart-close ui-cart-close" aria-label="Close cart" onClick={closeCart} autoFocus>×</button>
      </div>
      {!ready ? <CartSkeleton compact /> : !cart.length ? (
        <div className="cart-empty ui-cart-empty"><span className="cart-empty-icon ui-cart-empty-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M3 3h2l3 12h10l3-9H6M8 15l-1 3h12" /><circle cx="9" cy="21" r="1" /><circle cx="18" cy="21" r="1" /></svg></span><h3>Your cart is empty</h3>
          <p>Find a bottle for your next good moment.</p><Link href="/shop" className="button ui-button" onClick={closeCart}>Explore the collection</Link>
        </div>
      ) : <>
        <div className="cart-modal-lines ui-cart-modal-lines">
          {cart.map((line, index) => <article className="cart-modal-line ui-cart-modal-line" key={`${line.subProductId}:${line.sizeId || ''}`}>
            <CartThumbnail url={line.imageUrl} name={line.name} />
            <div className="cart-line-content ui-cart-line-content"><div className="cart-line-top ui-cart-line-top"><Link href={`/product/${line.subProductId}`} onClick={closeCart}>{line.name}</Link>
              <strong>{naira(line.price * line.quantity, 2)}</strong></div>
            <p>{line.label} · {naira(line.price, 2)} each</p>
            <div className="cart-line-actions ui-cart-line-actions"><div className="quantity ui-quantity">
              <button type="button" aria-label={`Decrease ${line.name}`} disabled={line.quantity <= 1} onClick={() => update(index, line.quantity - 1)}>−</button>
              <span aria-label={`Quantity for ${line.name}`}>{line.quantity}</span>
              <button type="button" aria-label={`Increase ${line.name}`} disabled={!canIncrease || line.quantity >= line.maximum} onClick={() => update(index, line.quantity + 1)}>+</button>
            </div><button type="button" className="text-button ui-text-button" aria-label={`Remove ${line.name}`} onClick={() => { update(index, 0); setNotice(`${line.name} removed from your cart.`); }}>Remove</button></div>
            {line.quantity >= line.maximum && <small className="cart-limit ui-cart-limit">Available quantity reached</small>}
            </div>
          </article>)}
        </div>
        <div className="cart-modal-footer ui-cart-modal-footer"><div className="cart-subtotal ui-cart-subtotal"><span>Estimated subtotal</span><strong>{naira(subtotal, 2)}</strong></div>
          <p>Delivery, final prices and availability are confirmed at checkout.</p>
          {canIncrease ? <Link href="/checkout" className="button ui-button" onClick={closeCart}>Continue to checkout ↗</Link> : <button type="button" className="button ui-button" disabled>Checking availability…</button>}
          <button type="button" className="text-button ui-text-button" onClick={closeCart}>Continue shopping</button>
        </div>
      </>}
      <p className={stockNotice ? "cart-stock-notice ui-cart-stock-notice" : "sr-only ui-sr-only"} role="status">{stockNotice || notice}</p>
    </dialog>
  );
}

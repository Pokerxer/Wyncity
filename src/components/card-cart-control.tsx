'use client';
import { useEffect, useRef, useState } from 'react';
import { availableOffer, purchaseOption } from '@/lib/catalogue';
import { naira, type Offer, type Variant } from '@/lib/types';
import { useCart } from '@/store/hooks';

export default function CardCartControl({ offer }: { offer: Offer }) {
  const { cart, add, ready, canIncrease, stockLimit } = useCart();
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [notice, setNotice] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const restoreFocus = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const multiple = offer.requiresVariant && offer.variants.length > 1;
  const single = offer.requiresVariant ? offer.variants[0] : undefined;
  const selected = offer.variants.find(size => size.id === selectedId);
  const remaining = (size?: Variant) => {
    const option = purchaseOption(offer, size);
    const quantity = cart.filter(line => line.subProductId === offer.id && line.sizeId === size?.id)
      .reduce((total, line) => total + line.quantity, 0);
    return option.available && quantity < stockLimit(offer.id, size?.id, option.maximum) &&
      (quantity > 0 || cart.length < 50);
  };
  const canAdd = ready && (multiple ? offer.variants.some(size => remaining(size)) : remaining(single));
  const addSize = (size?: Variant) => {
    const { price, maximum } = purchaseOption(offer, size);
    if (!ready || !canIncrease || price == null || !remaining(size)) return;
    add({ imageUrl: offer.images[0]?.url, subProductId: offer.id, ...(size ? { sizeId: size.id } : {}), name: offer.name,
      label: size?.label || 'Single unit', price, quantity: 1, maximum, alcoholic: offer.alcoholic });
    setNotice(`${size?.label || 'Single unit'} added to cart`);
    setOpen(false);
  };
  useEffect(() => {
    if (!open) return;
    const node = dialog.current;
    const overflow = document.body.style.overflow;
    node?.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      node?.close();
      document.body.style.overflow = overflow;
      restoreFocus.current = true;
      trigger.current?.focus();
    };
  }, [open]);
  useEffect(() => {
    if (open || !canIncrease || !restoreFocus.current) return;
    restoreFocus.current = false;
    if (trigger.current && !trigger.current.disabled) trigger.current.focus();
    else document.querySelector<HTMLElement>('.cart-link')?.focus();
  }, [open, canIncrease]);
  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(''), 4000);
    return () => window.clearTimeout(timeout);
  }, [notice]);
  const selectedOption = selected ? purchaseOption(offer, selected) : null;
  return <>
    <button ref={trigger} type="button" className="card-cart ui-card-cart" aria-label={`Add ${offer.name} to cart`}
      aria-haspopup={multiple ? 'dialog' : undefined} aria-disabled={!canIncrease || !canAdd} disabled={!canAdd}
      title={!availableOffer(offer) ? 'Unavailable' : !canAdd && ready ? 'Cart limit reached' : multiple ? 'Choose a size' : `Add ${single?.label || 'single unit'} to cart`}
      onClick={() => { if (!canIncrease) return; if (multiple) { setSelectedId(''); setOpen(true); } else addSize(single); }}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h2l3 12h10l3-9H6M8 15l-1 3h12M9 21h.01M18 21h.01" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
    {notice && <p className="card-add-notice ui-card-add-notice" role="status">✓ {notice}</p>}
    {multiple && <dialog ref={dialog} className="card-size-modal ui-card-size-modal" aria-label={`Choose a size for ${offer.name}`}
      onCancel={event => { event.preventDefault(); setOpen(false); }}
      onClick={event => { if (event.target === event.currentTarget) {
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) setOpen(false);
      } }}>
      <div className="card-size-heading ui-card-size-heading"><div><p className="eyebrow ui-eyebrow">CHOOSE YOUR SIZE</p><h2>{offer.name}</h2></div>
        <button type="button" className="cart-close ui-cart-close" aria-label="Close size selector" onClick={() => setOpen(false)} autoFocus>×</button></div>
      <fieldset><legend className="sr-only ui-sr-only">Size</legend>
        {offer.variants.map(size => {
          const option = purchaseOption(offer, size);
          const allowed = remaining(size);
          return <label key={size.id} className="card-size-option ui-card-size-option" data-unavailable={!allowed || undefined}>
            <input type="radio" name={`card-size-${offer.id}`} value={size.id} checked={selectedId === size.id}
              disabled={!allowed} onChange={() => setSelectedId(size.id)} />
            <span><strong>{size.label}</strong><small>{!option.available ? 'Unavailable' : !allowed ? 'Cart limit reached' : option.stock <= 5 ? `Only ${option.stock} left` : 'In stock'}</small></span>
            <strong>{option.price != null && option.price > 0 ? naira(option.price, 2) : 'Price unavailable'}</strong>
          </label>;
        })}
      </fieldset>
      <button type="button" className="button ui-button" disabled={!ready || !canIncrease || !selected || !remaining(selected)} onClick={() => addSize(selected)}>
        {selected && selectedOption?.price != null ? `Add ${selected.label} to cart · ${naira(selectedOption.price, 2)}` : 'Select a size to continue'}
      </button>
    </dialog>}
  </>;
}

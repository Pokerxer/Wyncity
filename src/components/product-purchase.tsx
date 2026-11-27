'use client';
import { useState } from 'react';
import type { Offer } from '@/lib/types';
import { naira } from '@/lib/types';
import { categoryLabel, defaultVariant, purchaseOption } from '@/lib/catalogue';
import { useCart } from '@/store/hooks';
import ProductGallery from './product-gallery';
import WhatsAppOrder from './whatsapp-order';

export default function ProductPurchase({ offer, demo, whatsappContact }: { offer: Offer; demo: boolean; whatsappContact: { phone: string; alternatePhone?: string; siteUrl: string } }) {
  const { add, cart, ready, canIncrease, stockLimit, openCart } = useCart();
  const [sizeId, setSizeId] = useState(defaultVariant(offer)?.id ?? '');
  const [amount, setAmount] = useState(1);
  const [notice, setNotice] = useState('');
  const size = offer.requiresVariant ? offer.variants.find(variant => variant.id === sizeId) : undefined;
  const { price, stock, maximum: offeredMaximum, available } = purchaseOption(offer, size);
  const maximum = stockLimit(offer.id, size?.id, offeredMaximum);
  const quantity = cart.filter(line => line.subProductId === offer.id && line.sizeId === size?.id).reduce((total, line) => total + line.quantity, 0);
  const remaining = Math.max(0, maximum - quantity);
  const requested = Math.min(amount, Math.max(1, remaining));
  const limitReached = quantity >= maximum;
  const availability = !available ? stock === 0 ? 'Sold out' : 'Unavailable' : maximum === 0 ? 'Unavailable' : stock <= 5 ? `Only ${stock} left` : 'In stock';
  const canBuy = ready && canIncrease && available && remaining > 0;
  const addSelected = () => {
    if (!canBuy || price == null) return;
    add({ imageUrl: offer.images[0]?.url, subProductId: offer.id, ...(size ? { sizeId: size.id } : {}), name: offer.name,
      label: size?.label || 'Single unit', price, quantity: requested, maximum, alcoholic: offer.alcoholic });
    setNotice(`${requested} × ${size?.label || 'Single unit'} added to your cart.`);
    setAmount(1);
  };
  return <>
    <article className="product-detail ui-product-detail">
      <ProductGallery offer={offer} demo={demo} />
      <div className="detail-information ui-detail-information">
        <p className="eyebrow ui-eyebrow">{categoryLabel(offer.beverageType)}</p>
        <h1>{offer.name}</h1>
        {offer.shortDescription && <p className="detail-summary ui-detail-summary">{offer.shortDescription}</p>}
        <div className="detail-status ui-detail-status" data-available={available && maximum > 0}><span aria-hidden="true" />{availability}</div>
        <p className="detail-price ui-detail-price" key={sizeId}>{price != null && price > 0 ? naira(price, 2) : 'Price unavailable'}</p>
        <div className="detail-options ui-detail-options">
          {offer.requiresVariant && offer.variants.length ? (
          <fieldset className="detail-size ui-detail-size">
            <legend><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m3 22 19-19 7 7-19 19Z"/><path d="m8 17 4 4m1-9 4 4m1-9 4 4"/></svg><span>Select Size</span></legend>
            <div className="size-options ui-size-options" role="radiogroup" aria-label="Select size">
              {offer.variants.map(variant => {
                const option = purchaseOption(offer, variant);
                const max = stockLimit(offer.id, variant.id, option.maximum);
                const isUnavailable = !option.available || max === 0;
                const isSelected = sizeId === variant.id;
                return (
                  <label
                    key={variant.id}
                    className={`size-option ui-size-option ${isSelected ? 'selected' : ''} ${isUnavailable ? 'unavailable' : ''}`}
                  >
                    <input type="radio" name={`size-${offer.id}`} value={variant.id} checked={isSelected}
                      aria-label={`${variant.label}${isUnavailable ? ' — Unavailable' : ''}`}
                      onChange={() => { setSizeId(variant.id); setAmount(1); setNotice(''); }} />
                    {isSelected && <span className="size-check ui-size-check" aria-hidden="true">✓</span>}
                    <span className="size-label ui-size-label">{variant.label}</span>
                    <span className="size-price ui-size-price">{naira(variant.sellingPrice, 2)}</span>
                    {isUnavailable && <span className="size-unavailable ui-size-unavailable" aria-hidden="true">Unavailable</span>}
                  </label>
                );
              })}
            </div>
          </fieldset>
        ) : (
          <p className="detail-unit ui-detail-unit">{offer.requiresVariant ? 'No sizes available' : 'Single unit'}</p>
        )}
          <div className="detail-quantity-section ui-detail-quantity-section"><span>Quantity</span><div className="detail-quantity ui-detail-quantity">
            <button type="button" aria-label="Decrease purchase quantity" disabled={requested <= 1 || !canBuy} onClick={() => setAmount(requested - 1)}>−</button>
            <output aria-label="Purchase quantity">{requested}</output>
            <button type="button" aria-label="Increase purchase quantity" disabled={!canBuy || requested >= remaining} onClick={() => setAmount(requested + 1)}>+</button>
          </div></div>
        </div>
        <p className="detail-limit ui-detail-limit">{quantity > 0 ? `${quantity} of this size in your cart. ` : ''}{canBuy ? `You can add up to ${remaining} more.` : limitReached && available ? 'Available quantity reached for this size.' : 'Select an available size to continue.'}</p>
        <button type="button" className="button ui-button detail-add ui-detail-add" disabled={!canBuy} aria-label={`Add ${offer.name} to cart`} onClick={addSelected}>
          {!available || maximum === 0 ? availability : limitReached ? 'Limit reached' : !ready || !canIncrease ? 'Checking availability…' : requested > 1 ? `Add ${requested} to cart · ${naira((price || 0) * requested, 2)}` : 'Add to cart +'}
        </button>
        <WhatsAppOrder offer={offer} variant={size} quantity={requested} contact={whatsappContact} demo={demo} />
        <div className="detail-feedback ui-detail-feedback"><p role="status">{notice}</p>{quantity > 0 && <button type="button" className="text-button ui-text-button" onClick={openCart}>View cart ({quantity}) ↗</button>}</div>
        <dl className="detail-facts ui-detail-facts">
          {offer.origin && <div><dt>Origin</dt><dd>{offer.origin}</dd></div>}
          {offer.beverageType !== 'accessory' && <div><dt>Alcohol</dt><dd>{offer.alcoholic ? `${offer.abv}% ABV` : 'Alcohol-free'}</dd></div>}
          <div><dt>Selected size</dt><dd>{size?.label || 'Single unit'}</dd></div>
        </dl>
        {offer.alcoholic && <p className="detail-age ui-detail-age">For adults aged 18 and over. Age confirmation is required at checkout.</p>}
      </div>
    </article>
    {(offer.description || offer.flavorNotes?.length) && <section className="detail-about ui-detail-about" aria-label="Product details">
      <h2>About this bottle</h2>{offer.description && <p>{offer.description}</p>}
      {!!offer.flavorNotes?.length && <div className="detail-notes ui-detail-notes">{offer.flavorNotes.map(note => <span key={note}>{categoryLabel(note)}</span>)}</div>}
    </section>}
  </>;
}

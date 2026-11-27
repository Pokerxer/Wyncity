'use client';
import { useEffect, useRef, useState } from 'react';
import type { Offer } from '@/lib/types';
import ProductImage from './product-image';

export default function ProductGallery({ offer, demo }: { offer: Offer; demo: boolean }) {
  const [position, setPosition] = useState(0);
  const [zoom, setZoom] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const count = offer.images.length;
  const move = (direction: number) => setPosition(current => (current + direction + count) % count);
  useEffect(() => {
    if (!zoom) return;
    const node = dialog.current;
    const overflow = document.body.style.overflow;
    node?.showModal();
    document.body.style.overflow = 'hidden';
    return () => { node?.close(); document.body.style.overflow = overflow; trigger.current?.focus(); };
  }, [zoom]);
  return <div className="detail-gallery ui-detail-gallery">
    <div className="detail-image-stage ui-detail-image-stage">
      <button ref={trigger} type="button" className="detail-image-button ui-detail-image-button" aria-label={count ? 'Enlarge product image' : 'Product image unavailable'}
        disabled={!count} aria-haspopup="dialog" onClick={() => setZoom(true)}>
        <ProductImage key={position} offer={offer} demo={demo} index={position} />
        {count > 0 && <span className="detail-zoom-label ui-detail-zoom-label" aria-hidden="true">↗ View larger</span>}
      </button>
      {count > 1 && <div className="detail-gallery-navigation ui-detail-gallery-navigation">
        <button type="button" aria-label="Previous product image" onClick={() => move(-1)}>←</button>
        <span>{position + 1} / {count}</span>
        <button type="button" aria-label="Next product image" onClick={() => move(1)}>→</button>
      </div>}
    </div>
    {count > 1 && <div className="detail-thumbnails ui-detail-thumbnails" role="group" aria-label="Product images">
      {offer.images.map((image, index) => <button type="button" key={`${image.url}-${index}`} aria-label={`Show product image ${index + 1}`}
        aria-pressed={position === index} onClick={() => setPosition(index)}>
        <ProductImage offer={offer} demo={false} index={index} />
      </button>)}
    </div>}
    <dialog ref={dialog} className="detail-image-dialog ui-detail-image-dialog" aria-label={`Image of ${offer.name}`}
      onCancel={event => { event.preventDefault(); setZoom(false); }}
      onClick={event => { if (event.currentTarget === event.target) setZoom(false); }}>
      <button type="button" className="cart-close ui-cart-close" aria-label="Close product image" onClick={() => setZoom(false)} autoFocus>×</button>
      <ProductImage key={position} offer={offer} demo={demo} index={position} />
    </dialog>
  </div>;
}

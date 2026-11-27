'use client';
import { useState } from 'react';
import type { Offer } from '@/lib/types';
import Bottle from './bottle';
export default function ProductImage({ offer, demo, index = 0 }: { offer: Offer; demo: boolean; index?: number }) {
  const [failed, setFailed] = useState(false);
  const image = offer.images[index];
  if (image && !failed) return <img src={image.url} alt={image.alt || offer.name} loading="lazy" decoding="async" onError={() => setFailed(true)} />;
  if (demo) return <Bottle kind={offer.beverageType} />;
  return <div className="product-image-placeholder ui-product-image-placeholder" role="img" aria-label={`Image unavailable for ${offer.name}`}><svg viewBox="0 0 32 64" fill="none" stroke="currentColor" aria-hidden="true"><path d="M12 2h8v17c0 5 7 7 7 15v25c0 2-2 3-4 3H9c-2 0-4-1-4-3V34c0-8 7-10 7-15V2Z" /><path d="M5 37h22v15H5" /></svg><span>Image unavailable</span></div>;
}
